const runtimeUrl = 'https://cdn.jsdelivr.net/npm/@sherpaw/asr@0.3.0/dist/index.js';
const modelUrl = 'https://huggingface.co/Henil1/indic-lekhan/resolve/d13a34654cf84f5db266d3e36737f9f22e1183f4/640ms/';
const weights = {
  'encoder.int8.onnx': [26600262, 'ff41c9251933ae3623b014ce42b502b9ade32d7646330286bdf3992d6aee85b9'],
  'decoder.int8.onnx': [1052689, 'ffd6830adb9da04c91dfea514a8a5b546ee55dd3b0d61e82cb61ed1966db4100'],
  'joiner-hi.int8.onnx': [781479, 'c78586bd1b181b739c68dde3ce1b966176bd56044ab9401a6ebd70eee167d0ed'],
  'tokens.txt': [20578, '7b954984d94ed30f54a41e1f24e397f97c81d77bf0436f1102b05fe2d5605c67']
};
let load;
let queue = Promise.resolve();

async function download(file, update) {
  const [size, checksum] = weights[file];
  const url = modelUrl + file;
  const cache = await caches.open('gaon-precise-hindi-v1').catch(() => null);
  const stored = await cache?.match(url).catch(() => null);
  if (stored) {
    const bytes = new Uint8Array(await stored.arrayBuffer());
    if (bytes.length === size) {
      update(size);
      return bytes;
    }
    await cache.delete(url).catch(() => {});
  }
  const response = await fetch(url, {credentials: 'omit', signal: AbortSignal.timeout(85000)});
  if (!response.ok || !response.body) throw new Error('Hindi pack download unavailable');
  const stream = response.body.getReader();
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (;;) {
    const {value, done} = await stream.read();
    if (done) break;
    bytes.set(value, offset);
    offset += value.length;
    update(offset);
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const actual = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  if (offset !== size || actual !== checksum) throw new Error('Hindi pack verification failed');
  await cache?.put(url, new Response(bytes)).catch(() => {});
  return bytes;
}

function boot(id) {
  load ??= (async () => {
    const total = Object.values(weights).reduce((sum, [size]) => sum + size, 0);
    const progress = new Map();
    const [runtime, files] = await Promise.all([
      import(runtimeUrl).then(async sdk => ({sdk, module: await sdk.initASRModule()})),
      Promise.all(Object.keys(weights).map(async file => [file, await download(file, size => {
        progress.set(file, size);
        const completed = Array.from(progress.values()).reduce((sum, bytes) => sum + bytes, 0);
        self.postMessage({id, status: 'download', percent: Math.min(99, Math.floor(completed * 100 / total))});
      })]))
    ]);
    const {sdk, module} = runtime;
    for (const [name, bytes] of files) module.FS_createDataFile('/', name, bytes, true, false);
    return sdk.createOnlineRecognizer(module, {
      modelConfig: {
        transducer: {encoder: '/encoder.int8.onnx', decoder: '/decoder.int8.onnx', joiner: '/joiner-hi.int8.onnx'},
        tokens: '/tokens.txt', numThreads: 1, debug: 0
      },
      decodingMethod: 'greedy_search'
    });
  })().catch(error => {
    load = undefined;
    throw error;
  });
  return load;
}

function recognize(recognizer, audio) {
  const stream = recognizer.createStream();
  try {
    stream.acceptWaveform(16000, audio);
    stream.acceptWaveform(16000, new Float32Array(16000));
    stream.inputFinished();
    while (recognizer.isReady(stream)) recognizer.decode(stream);
    const result = recognizer.getResult(stream);
    return {words: (result.text || '').replace(/<\/?hi>/gu, '').trim(), language: 'hi', engine: 'indic-lekhan'};
  } finally {
    stream.free();
  }
}

self.onmessage = ({data}) => {
  queue = queue.then(async () => {
    try {
      const recognizer = await boot(data.id);
      const result = data.action === 'warm' ? true : recognize(recognizer, data.audio);
      self.postMessage({id: data.id, result});
    } catch (error) {
      self.postMessage({id: data.id, error: error.message || 'Hindi model unavailable'});
    }
  });
};
