const voices = new Map();
const compactVoices = new Map();
let library;
let runtime;

function loadLibrary() {
  library ??= import('https://cdn.jsdelivr.net/npm/ninada@5.1.2/dist/index.mjs').then(module => module.default).catch(error => {
    library = undefined;
    throw error;
  });
  return library;
}

function getVoice(language, compact) {
  const pool = compact ? compactVoices : voices;
  if (!pool.has(language)) {
    const request = (async () => {
      const ninada = await loadLibrary();
      if (compact) return ninada(language, {lang: language});
      runtime ??= import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.bundle.min.mjs').catch(error => {
        runtime = undefined;
        throw error;
      });
      const ort = await runtime;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = {
        wasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.wasm'
      };
      const weights = 'https://huggingface.co/gnumanth/ninada/resolve/25143ee2842dd7bd9e2955b94797d43590ca676e/onnx_mobile/';
      return ninada('gnumanth/ninada', {
        lang: language, voice: 'female', device: 'wasm', ort,
        models: {
          [language]: weights + language + '.onnx',
          [language + '_female']: weights + language + '_female.onnx'
        }
      });
    })().catch(error => {
      pool.delete(language);
      throw error;
    });
    pool.set(language, request);
  }
  return pool.get(language);
}

self.onmessage = async ({data}) => {
  const {id, words, language, action} = data;
  const compact = action === 'voice-lite' || Boolean(data.compact);
  try {
    const voice = await getVoice(language, compact);
    const sections = data.sections || [words];
    const parts = [];
    let rate;
    for (const section of sections) {
      const {pcm, meta} = await voice.synthesize(section, {
        lang: language, maxClauseChars: 130, rate: 0.96, tier: compact ? 'klatt' : 'auto'
      });
      if (pcm.length < 1000 || !pcm.some(sample => Math.abs(sample) > 0.003) ||
          (!compact && meta.tier !== 'neural_onnx') || (rate && rate !== meta.sampleRate)) {
        throw new Error('Requested voice unavailable');
      }
      rate = meta.sampleRate;
      parts.push(pcm);
    }
    const gap = Math.round(rate * 0.22);
    const audio = new Float32Array(parts.reduce((total, part) => total + part.length, gap * (parts.length - 1)));
    let offset = 0;
    for (const part of parts) {
      audio.set(part, offset);
      offset += part.length + gap;
    }
    self.postMessage({id, result: {audio, rate, compact}}, [audio.buffer]);
  } catch (error) {
    self.postMessage({id, error: error.message || 'Narration unavailable'});
  }
};
