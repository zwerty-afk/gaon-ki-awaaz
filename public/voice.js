const requests = new Map();
const workers = new Map();
let sequence = 0;

export function model(action, payload = {}, progress = () => {}) {
  const path = action === 'voice' ? '/narration.js' : '/models.js';
  let worker = workers.get(path);
  if (!worker) {
    worker = new Worker(path, {type: 'module'});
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
    }, action === 'voice' ? 60000 : 300000);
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

  async open() {
    if (this.context && this.context.state !== 'closed') {
      await this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    try {
      await context.resume();
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1}
      });
      this.stream.getAudioTracks().forEach(track => { track.enabled = false; });
      await context.audioWorklet.addModule('/audio-worklet.js');
      this.node = new AudioWorkletNode(context, 'field-audio');
      const silence = context.createGain();
      silence.gain.value = 0;
      context.createMediaStreamSource(this.stream).connect(this.node).connect(silence).connect(context.destination);
      this.node.port.onmessage = ({data}) => this.receive(data);
    } catch (error) {
      this.close();
      throw error;
    }
  }

  start(longTurn = false) {
    this.active = true;
    this.parts = [];
    this.preroll = [];
    this.level = 0.004;
    this.last = 0;
    this.started = 0;
    this.voiced = 0;
    this.opened = performance.now();
    this.checkpoint = this.opened;
    this.longTurn = longTurn;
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
        if (this.voiced > 0.2) this.callbacks.stop();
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
    this.stream.getAudioTracks().forEach(track => { track.enabled = false; });
    if (this.voiced < 0.16) return null;
    return pack(this.parts, this.context.sampleRate);
  }

  close() {
    this.active = false;
    this.stream?.getTracks().forEach(track => track.stop());
    if (this.context && this.context.state !== 'closed') this.context.close().catch(() => {});
    this.context = null;
  }
}

let playing;
let playbackToken = 0;
let finishSpeech;
let playbackContext;
let narrationBusy = false;
const readyVoices = new Set();

export function unlockSpeech() {
  try {
    playbackContext ??= new AudioContext();
    if (playbackContext.state !== 'running') playbackContext.resume().catch(() => {});
  } catch {}
}

export function stopSpeaking() {
  playbackToken++;
  globalThis.speechSynthesis?.cancel();
  if (playing) {
    try { playing.stop(); } catch {}
  }
  finishSpeech?.();
}

async function narrative(words, language) {
  if (narrationBusy) return null;
  narrationBusy = true;
  const fast = readyVoices.has(language);
  const work = model('voice', {words, language}).then(result => {
    readyVoices.add(language);
    return result;
  }).catch(() => null).finally(() => { narrationBusy = false; });
  let timer;
  try {
    return await Promise.race([work, new Promise(resolve => {
      timer = setTimeout(resolve, fast ? Math.min(8500, Math.max(3000, words.length * 24)) : 2200);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

function playNeural({audio, rate}, context) {
  return new Promise((resolve, reject) => {
    const buffer = context.createBuffer(1, audio.length, rate);
    buffer.copyToChannel(audio, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const clean = () => {
      clearTimeout(timer);
      if (playing === source) playing = undefined;
      if (finishSpeech === finish) finishSpeech = undefined;
    };
    const finish = () => {
      clean();
      resolve();
    };
    const timer = setTimeout(() => {
      try { source.stop(); } catch {}
      finish();
    }, Math.min(90000, (buffer.duration + 2) * 1000));
    playing = source;
    finishSpeech = finish;
    source.onended = finish;
    try {
      source.start();
    } catch (error) {
      clean();
      reject(error);
    }
  });
}

export async function speak(words, locale, recorderContext, onPlayback = () => {}) {
  const token = ++playbackToken;
  const engine = globalThis.speechSynthesis;
  const lang = locale.split('-')[0];
  const context = recorderContext?.state === 'running' ? recorderContext : playbackContext;
  if (context?.state === 'running') {
    const spoken = await narrative(words, lang);
    if (token !== playbackToken) return;
    if (spoken) {
      try {
        onPlayback('neural');
        await playNeural(spoken, context);
        return;
      } catch {
        if (token !== playbackToken) return;
      }
    }
  }
  if (!engine || token !== playbackToken) return;
  const voices = engine.getVoices();
  const matchingVoice = voices.find(item => item.localService && item.lang.toLowerCase() === locale.toLowerCase()) ||
    voices.find(item => item.localService && item.lang.toLowerCase().split('-')[0] === lang);
  await new Promise(resolve => {
    const utterance = new SpeechSynthesisUtterance(words);
    utterance.lang = locale;
    if (matchingVoice) utterance.voice = matchingVoice;
    utterance.rate = 0.93;
    const done = () => {
      clearTimeout(timer);
      if (finishSpeech === done) finishSpeech = undefined;
      resolve();
    };
    let timer = setTimeout(() => {
      engine.cancel();
      done();
    }, 2600);
    utterance.onstart = () => {
      onPlayback('browser');
      clearTimeout(timer);
      timer = setTimeout(() => {
        engine.cancel();
        done();
      }, Math.min(90000, Math.max(4500, words.length * 110)));
    };
    finishSpeech = done;
    utterance.onend = done;
    utterance.onerror = done;
    try { engine.speak(utterance); } catch { done(); }
  });
}
