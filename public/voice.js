const requests = new Map();
const workers = new Map();
let sequence = 0;

export function model(action, payload = {}, progress = () => {}) {
  if (payload.language === 'hi-precise' && (action === 'warm' || action === 'transcribe')) {
    return runWorker('/hindi-model.js', action, payload, progress).catch(() =>
      runWorker('/models.js', action, {...payload, language: 'hi'}, progress));
  }
  return runWorker(action.startsWith('voice') ? '/narration.js' : '/models.js', action, payload, progress);
}

function runWorker(path, action, payload, progress) {
  let worker = workers.get(path);
  if (!worker) {
    worker = new Worker(path, {type: path === '/models.js' ? 'classic' : 'module'});
    workers.set(path, worker);
    worker.onmessage = ({data}) => {
      const request = requests.get(data.id);
      if (!request) return;
      if (data.status) return request.progress(data.percent);
      clearTimeout(request.timer);
      requests.delete(data.id);
      if (data.error) request.reject(new Error(data.error));
      else request.resolve(data.result);
    };
    worker.onerror = () => {
      for (const [id, request] of requests) {
        if (request.path !== path) continue;
        clearTimeout(request.timer);
        request.reject(new Error('Speech worker could not start.'));
        requests.delete(id);
      }
      worker.terminate();
      workers.delete(path);
    };
  }
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      requests.delete(id);
      reject(new Error('Speech model timed out.'));
    }, action === 'voice-lite' ? 12000 : action === 'voice' ? 60000 : 150000);
    requests.set(id, {resolve, reject, progress, timer, path});
    worker.postMessage({id, action, ...payload});
  });
}

export function pack(chunks, rate) {
  const joined = new Float32Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  const ratio = rate / 16000;
  if (ratio === 1) return joined;
  const result = new Float32Array(Math.floor(joined.length / ratio));
  for (let i = 0; i < result.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.max(start + 1, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += joined[j] || 0;
    result[i] = sum / (end - start);
  }
  return result;
}

export async function fromFile(file) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await file.arrayBuffer());
    return pack([decoded.getChannelData(0)], decoded.sampleRate);
  } finally {
    await context.close();
  }
}

export class Recorder {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.active = false;
  }

  arm() {
    if (!this.context || this.context.state === 'closed') this.context = new AudioContext();
    const resume = this.context.resume();
    resume.catch(() => {});
    return resume;
  }

  async open() {
    const track = this.stream?.getAudioTracks()[0];
    if (this.context && this.context.state !== 'closed' && track?.readyState === 'live') {
      await this.context.resume();
      return;
    }
    this.release();
    const resume = this.arm();
    const context = this.context;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1}
      });
      if (this.context !== context) {
        stream.getTracks().forEach(track => track.stop());
        throw new DOMException('Request canceled', 'AbortError');
      }
      this.stream = stream;
      const activeTrack = stream.getAudioTracks()[0];
      if (!activeTrack) throw new Error('No audio input was found.');
      activeTrack.enabled = false;
      activeTrack.addEventListener('ended', () => {
        if (this.stream?.getAudioTracks()[0] !== activeTrack) return;
        this.close();
        this.callbacks.lost();
      }, {once: true});
      await resume;
      const input = context.createMediaStreamSource(this.stream);
      const silence = context.createGain();
      silence.gain.value = 0;
      try {
        await context.audioWorklet.addModule('/audio-worklet.js');
        this.node = new AudioWorkletNode(context, 'field-audio');
        this.node.port.onmessage = ({data}) => this.receive(data);
      } catch {
        this.node = context.createScriptProcessor(4096, 1, 1);
        this.node.onaudioprocess = event => this.receive(new Float32Array(event.inputBuffer.getChannelData(0)));
      }
      this.input = input;
      this.silence = silence;
      input.connect(this.node).connect(silence).connect(context.destination);
    } catch (error) {
      if (this.context === context) this.close();
      throw error;
    }
  }

  start(turn = 'standard') {
    this.active = true;
    this.parts = [];
    this.preroll = [];
    this.level = 0.004;
    this.last = 0;
    this.started = 0;
    this.voiced = 0;
    this.opened = performance.now();
    this.checkpoint = this.opened;
    this.longTurn = turn === 'account';
    this.minimumVoice = turn === 'yes-no' ? 0.07 : 0.16;
    this.stream.getAudioTracks().forEach(track => { track.enabled = true; });
  }

  receive(data) {
    if (!this.active) return;
    const now = performance.now();
    let total = 0;
    for (const sample of data) total += sample * sample;
    const rms = Math.sqrt(total / data.length);
    const talking = rms > Math.max(0.009, this.level * 2.1);
    if (!talking || now - this.opened < 270) this.level = this.level * 0.94 + Math.min(rms, 0.035) * 0.06;
    this.callbacks.level(rms);
    if (talking) {
      this.voiced += data.length / this.context.sampleRate;
      if (!this.started) {
        this.started = now;
        this.parts.push(...this.preroll);
      }
      this.last = now;
    }
    if (this.started) {
      this.parts.push(data);
      if (now - this.checkpoint > 6500) {
        this.checkpoint = now;
        this.callbacks.checkpoint(pack(this.parts, this.context.sampleRate));
      }
      const pause = this.longTurn ? 4500 : 2650;
      if (now - this.last > pause || now - this.started > (this.longTurn ? 75000 : 30000)) {
        if (this.voiced >= this.minimumVoice) this.callbacks.stop();
        else this.callbacks.silent();
      }
    } else {
      this.preroll.push(data);
      if (this.preroll.length > 5) this.preroll.shift();
      if (now - this.opened > 29000) this.callbacks.silent();
    }
  }

  stop() {
    if (!this.active) return null;
    this.active = false;
    const samples = this.voiced < this.minimumVoice ? null : pack(this.parts, this.context.sampleRate);
    this.release();
    return samples;
  }

  release() {
    const stream = this.stream;
    this.stream = null;
    stream?.getTracks().forEach(track => track.stop());
    this.input?.disconnect();
    this.node?.disconnect();
    this.silence?.disconnect();
    this.input = this.node = this.silence = null;
  }

  close() {
    this.active = false;
    this.release();
    if (this.context && this.context.state !== 'closed') this.context.close().catch(() => {});
    this.context = null;
  }

}

let playbackToken = 0;
let finishSpeech;
let audioUrl;
let narrationBusy = false;
const readyVoices = new Set();

export function speechWave(samples, rate) {
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const header = new DataView(bytes);
  const write = (offset, text) => {
    for (let i = 0; i < text.length; i++) header.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, 'RIFF');
  header.setUint32(4, bytes.byteLength - 8, true);
  write(8, 'WAVEfmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, rate, true);
  header.setUint32(28, rate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  write(36, 'data');
  header.setUint32(40, samples.length * 2, true);
  let peak = 0;
  for (const sample of samples) if (Number.isFinite(sample)) peak = Math.max(peak, Math.abs(sample));
  const gain = peak ? Math.min(5, 0.86 / peak) : 1;
  const fadeLength = Math.min(Math.floor(rate * 0.015), Math.floor(samples.length / 8));
  for (let i = 0; i < samples.length; i++) {
    const sample = Number.isFinite(samples[i]) ? samples[i] : 0;
    const edge = Math.min(i, samples.length - 1 - i);
    const fade = edge < fadeLength ? (1 - Math.cos(Math.PI * edge / fadeLength)) / 2 : 1;
    header.setInt16(44 + i * 2, Math.round(sample * fade * gain * 32767), true);
  }
  return new Blob([bytes], {type: 'audio/wav'});
}

function player() {
  return document.getElementById('speech-output');
}

function setAudio(element, wave) {
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = URL.createObjectURL(wave);
  element.src = audioUrl;
  return audioUrl;
}

export function stopSpeaking() {
  playbackToken++;
  const element = player();
  finishSpeech?.(false);
  if (!element) return;
  element.pause();
  element.hidden = true;
  delete element.dataset.replay;
}

function startStudio(words, language) {
  if (narrationBusy) return null;
  narrationBusy = true;
  return model('voice', {words, language}).then(result => {
    readyVoices.add(language);
    return result;
  }).catch(() => null).finally(() => { narrationBusy = false; });
}

async function narrative(words, language, quality) {
  const fast = readyVoices.has(language);
  const work = quality === 'studio' ? startStudio(words, language) : null;
  if (work) {
    let timer;
    try {
      const result = await Promise.race([work, new Promise(resolve => {
        timer = setTimeout(resolve, fast ? Math.min(7500, Math.max(2500, words.length * 24)) : 1500);
      })]);
      if (result) return result;
    } finally {
      clearTimeout(timer);
    }
  }
  return model('voice-lite', {words, language}).catch(() => null);
}

function playMedia(spoken, onPlayback, clip, onBlocked) {
  const element = player();
  if (!element) return Promise.resolve(false);
  finishSpeech?.(false);
  element.hidden = false;
  delete element.dataset.replay;
  if (clip) {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = undefined;
    element.src = clip;
  } else {
    setAudio(element, speechWave(spoken.audio, spoken.rate));
  }
  return new Promise(resolve => {
    let timer;
    const finish = (completed, replay = false) => {
      if (finishSpeech !== finish) return;
      finishSpeech = undefined;
      clearTimeout(timer);
      element.removeEventListener('playing', started);
      element.removeEventListener('ended', ended);
      element.removeEventListener('error', failed);
      element.hidden = !replay;
      if (replay) {
        element.pause();
        element.dataset.replay = 'true';
        element.hidden = false;
      }
      resolve(completed);
    };
    const started = () => {
      clearTimeout(timer);
      const seconds = Number.isFinite(element.duration) ? element.duration : 115;
      timer = setTimeout(blocked, Math.max(5000, (seconds - (element.currentTime || 0) + 8) * 1000));
      onPlayback(clip || !spoken.compact ? 'neural' : 'compact');
    };
    const ended = () => finish(true);
    const failed = () => finish(false);
    const blocked = () => {
      if (finishSpeech !== finish) return;
      if (!onBlocked) return finish(false, true);
      clearTimeout(timer);
      element.pause();
      onBlocked();
    };
    finishSpeech = finish;
    element.addEventListener('playing', started);
    element.addEventListener('ended', ended, {once: true});
    element.addEventListener('error', failed, {once: true});
    timer = setTimeout(blocked, 4000);
    element.play().catch(error => error.name === 'NotAllowedError' ? blocked() : failed());
  });
}

export async function speak(words, locale, quality, onPlayback = () => {}, clip) {
  const token = ++playbackToken;
  const language = locale.split('-')[0];
  if (clip) {
    const playback = await playMedia(null, onPlayback, clip);
    if (token !== playbackToken) return false;
    if (playback && quality === 'studio' && !readyVoices.has(language)) startStudio(words, language);
    return playback;
  }
  const spoken = await narrative(words, language, quality);
  if (token !== playbackToken || !spoken) return false;
  return playMedia(spoken, onPlayback);
}

export async function speakReport(words, locale, quality, onPlayback, onBlocked) {
  const token = ++playbackToken;
  const language = locale.split('-')[0];
  const sections = words.split(/\n\s*\n/u).map(section => section.replace(/\s*[·—]\s*/gu, ', ').trim()).filter(Boolean);
  if (!sections.length) return false;
  const compact = quality === 'compact' && language !== 'hi';
  const payload = {sections, language, compact};
  const spoken = await model('voice-report', payload).catch(() => {
    if (language === 'hi' || compact || token !== playbackToken) return null;
    return model('voice-report', {...payload, compact: true}).catch(() => null);
  });
  if (!spoken || token !== playbackToken) return false;
  return playMedia(spoken, onPlayback, undefined, onBlocked);
}
