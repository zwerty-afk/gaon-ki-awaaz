const modelLoaders = new Map();
let runtime;

async function model(task, name, dtype, id) {
  const key = task + ':' + name;
  if (!modelLoaders.has(key)) {
    const promise = (async () => {
      runtime ??= import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js').catch(error => {
        runtime = undefined;
        throw error;
      });
      const {pipeline, env} = await runtime;
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      env.backends.onnx.wasm.numThreads = 1;
      return pipeline(task, name, {
        dtype, device: 'wasm',
        progress_callback: result => {
          if (result.status === 'progress' && result.file?.includes('onnx')) {
            self.postMessage({id, status: 'download', percent: Math.floor(result.progress || 0)});
          }
        }
      });
    })().catch(error => {
      modelLoaders.delete(key);
      throw error;
    });
    modelLoaders.set(key, promise);
  }
  return modelLoaders.get(key);
}

const whisperLocale = {hi: 'hindi', mr: 'marathi', en: 'english'};

async function transcribe({id, audio, language}) {
  const pipe = await model('automatic-speech-recognition', 'Xenova/whisper-base', 'q8', id);
  const options = {task: 'transcribe', chunk_length_s: 24, stride_length_s: 3, return_timestamps: true, return_language: true};
  if (whisperLocale[language]) options.language = whisperLocale[language];
  const result = await pipe(audio, options);
  return {words: result.text.trim(), language: result.chunks?.[0]?.language || language || ''};
}

self.onmessage = async ({data}) => {
  const {id, action} = data;
  try {
    if (action === 'warm') {
      await model('automatic-speech-recognition', 'Xenova/whisper-base', 'q8', id);
      self.postMessage({id, result: true});
      return;
    }
    if (action === 'voice') {
      const pipe = await model('text-to-speech', 'naklitechie/mms-tts-or-ONNX', 'fp32', id);
      const result = await pipe(data.words);
      self.postMessage({id, result: {audio: result.audio, rate: result.sampling_rate}}, [result.audio.buffer]);
      return;
    }
    self.postMessage({id, result: await transcribe(data)});
  } catch (error) {
    self.postMessage({id, error: error.message || 'Speech model unavailable'});
  }
};
