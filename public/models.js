const modelLoaders = new Map();
let runtime;

async function model(task, name, dtype, id, subfolder = 'onnx') {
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
        dtype, subfolder, device: 'wasm',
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

const languageTokens = [[50259, 'en'], [50276, 'hi'], [50320, 'mr']];
const whisperLocale = {hi: 'hindi', mr: 'marathi', en: 'english'};

async function spokenLanguage(pipe, audio) {
  const {LogitsProcessorList} = await runtime;
  const processors = new LogitsProcessorList();
  processors.push((_, logits) => {
    const scores = languageTokens.map(([id]) => logits.data[id]);
    logits.data.fill(-Infinity);
    for (const [position, [id]] of languageTokens.entries()) logits.data[id] = scores[position];
    return logits;
  });
  const {input_features} = await pipe.processor(audio.subarray(0, 16000 * 14));
  const token = await pipe.model.generate({
    inputs: input_features, decoder_input_ids: [50258], max_new_tokens: 1, logits_processor: processors
  });
  const value = Number(token.tolist()[0].at(-1));
  return languageTokens.find(([id]) => id === value)?.[1] || 'en';
}

async function transcribe({id, audio, language}) {
  const pipe = await model('automatic-speech-recognition', 'Xenova/whisper-base', 'q8', id);
  const detected = whisperLocale[language] ? language : await spokenLanguage(pipe, audio);
  const result = await pipe(audio, {
    task: 'transcribe', language: whisperLocale[detected], chunk_length_s: 24, stride_length_s: 3, return_timestamps: true
  });
  return {words: result.text.trim(), language: detected};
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
      const pipe = await model('text-to-speech', 'naklitechie/mms-tts-or-ONNX', 'fp32', id, '');
      const result = await pipe(data.words);
      self.postMessage({id, result: {audio: result.audio, rate: result.sampling_rate}}, [result.audio.buffer]);
      return;
    }
    self.postMessage({id, result: await transcribe(data)});
  } catch (error) {
    self.postMessage({id, error: error.message || 'Speech model unavailable'});
  }
};
