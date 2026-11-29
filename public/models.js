const modelLoaders = new Map();
const profiles = {
  field: {name: 'Hirecentive-D3l/Whisper-Hindi2Hinglish-Swift-ONNX', revision: '24211661105a7bb9e96a170fb92db173667e31fd'},
  multilingual: {name: 'Xenova/whisper-base', revision: '64da57285918e20ea79ea5c88eed7197933abaa8'}
};
const languageTokens = [[50259, 'en'], [50276, 'hi'], [50320, 'mr']];
let runtime;

function profile(language) {
  return ['en', 'mr'].includes(language) ? 'multilingual' : 'field';
}

async function recognizer(key, id) {
  if (!modelLoaders.has(key)) {
    const {name, revision} = profiles[key];
    const promise = (async () => {
      runtime ??= import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js').catch(error => {
        runtime = undefined;
        throw error;
      });
      const {pipeline, env} = await runtime;
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      env.backends.onnx.wasm.numThreads = 1;
      const progress = new Map();
      return pipeline('automatic-speech-recognition', name, {
        revision, dtype: 'q8', device: 'wasm',
        progress_callback: item => {
          if (!item.file?.includes('.onnx')) return;
          if (item.status === 'done') progress.set(item.file, 100);
          else if (item.status === 'progress' && Number.isFinite(item.progress)) progress.set(item.file, item.progress);
          const percent = Math.floor([...progress.values()].reduce((sum, value) => sum + value, 0) / 2);
          self.postMessage({id, status: 'download', percent: Math.min(99, percent)});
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

async function spokenLanguage(pipe, audio) {
  const {LogitsProcessorList} = await runtime;
  const processors = new LogitsProcessorList();
  processors.push((_, logits) => {
    const scores = languageTokens.map(([id]) => logits.data[id]);
    logits.data.fill(-Infinity);
    for (const [position, [id]] of languageTokens.entries()) logits.data[id] = scores[position];
    return logits;
  });
  const {input_features} = await pipe.processor(audio.subarray(0, 16000 * 12));
  const token = await pipe.model.generate({
    inputs: input_features, decoder_input_ids: [50258], max_new_tokens: 1, logits_processor: processors
  });
  const value = Number(token.tolist()[0].at(-1));
  return languageTokens.find(([id]) => id === value)?.[1] || 'hi';
}

async function transcribe({id, audio, language}) {
  let key = profile(language);
  let pipe = await recognizer(key, id);
  const detected = language || await spokenLanguage(pipe, audio).catch(() => 'hi');
  if (detected === 'mr' && key === 'field') {
    key = 'multilingual';
    pipe = await recognizer(key, id);
  }
  const result = await pipe(audio, {
    task: 'transcribe', language: key === 'field' ? 'hi' : detected,
    chunk_length_s: 24, stride_length_s: 3, condition_on_prev_tokens: false
  });
  return {words: result.text.trim(), language: detected};
}

self.onmessage = async ({data}) => {
  const {id, action, language} = data;
  try {
    if (action === 'warm') {
      await recognizer(profile(language), id);
      self.postMessage({id, result: true});
      return;
    }
    self.postMessage({id, result: await transcribe(data)});
  } catch (error) {
    self.postMessage({id, error: error.message || 'Speech model unavailable'});
  }
};
