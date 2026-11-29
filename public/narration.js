const voices = new Map();
let runtime;

async function getVoice(language) {
  if (!voices.has(language)) {
    const request = (async () => {
      runtime ??= Promise.all([
        import('https://cdn.jsdelivr.net/npm/ninada@5.1.2/dist/index.mjs'),
        import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.bundle.min.mjs')
      ]).catch(error => {
        runtime = undefined;
        throw error;
      });
      const [{default: ninada}, ort] = await runtime;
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
      voices.delete(language);
      throw error;
    });
    voices.set(language, request);
  }
  return voices.get(language);
}

self.onmessage = async ({data}) => {
  const {id, words, language} = data;
  try {
    const voice = await getVoice(language);
    const {pcm, meta} = await voice.synthesize(words, {lang: language, maxClauseChars: 150, rate: 0.96});
    if (meta.tier !== 'neural_onnx' || pcm.length < 1000) throw new Error('Neural voice unavailable');
    self.postMessage({id, result: {audio: pcm, rate: meta.sampleRate}}, [pcm.buffer]);
  } catch (error) {
    self.postMessage({id, error: error.message || 'Narration unavailable'});
  }
};
