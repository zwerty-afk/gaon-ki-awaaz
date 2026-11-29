const needle = 'https://cdn.jsdelivr.net/gh/udgamlabs/shruti@68a8d77e88e58ed1201cc20a9c4adc5d9750723f/examples/browser/needle/';
const weights = {
  hi: ['byteknotlabs/AksharSTT-V4/resolve/dc56f031e121941d77216ca6a80e3e05368bcf2c/akshar-v4.cact', 29546527, '076782372806bc2f6a74299d857fd37b22ec1609ddfbab5a02c2078d5493bd75'],
  mr: ['udgamlabs/shruti-marathi/resolve/f81f681d63140df46b26560cadedf4ac1405889c/shruti-marathi.cact', 29659445, 'f51a92944cc25515e703518cfef5ec9c52bf0db4cf91741530ebdded1df5bb05'],
  or: ['udgamlabs/shruti-odia/resolve/757a74f028378a9845f21277b76a33d058a722e1/shruti-odia.cact', 29742249, 'e2818089abbd521b2224c01eec0d40e926673427d1abb0f78c27ebcfef71541d']
};
const encoder = new TextEncoder();
let engine;
let loaded;
let runtimeBytes;
let queue = Promise.resolve();

async function cachedFetch(url, size, digest, progress) {
  const cache = await caches.open('gaon-speech-packs-v1').catch(() => null);
  const saved = await cache?.match(url).catch(() => null);
  if (saved) {
    const data = await saved.arrayBuffer();
    if (!size || data.byteLength === size) return data;
    await cache.delete(url).catch(() => {});
  }
  const response = await fetch(url, {credentials: 'omit', signal: AbortSignal.timeout(120000)});
  if (!response.ok) throw new Error('Speech pack download failed (' + response.status + ')');
  let data;
  if (size && response.body) {
    const stream = response.body.getReader();
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (;;) {
      const {done, value} = await stream.read();
      if (done) break;
      bytes.set(value, offset);
      offset += value.length;
      progress(Math.min(99, Math.floor(offset * 100 / size)));
    }
    if (offset !== size) throw new Error('Speech pack download was incomplete');
    data = bytes.buffer;
  } else {
    data = await response.arrayBuffer();
  }
  if (digest) {
    const hashed = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const actual = Array.from(hashed, byte => byte.toString(16).padStart(2, '0')).join('');
    if (actual !== digest) throw new Error('Speech pack verification failed');
  }
  await cache?.put(url, new Response(data)).catch(() => {});
  return data;
}

function copyBytes(current, bytes) {
  const ptr = current._malloc(Math.max(4, bytes.length));
  if (!ptr) throw new Error('The device ran out of memory');
  current.HEAPU8.set(bytes, ptr);
  return ptr;
}

async function boot(language, id) {
  const key = ['mr', 'or'].includes(language) ? language : 'hi';
  if (engine && loaded === key) return engine;
  if (typeof createNeedle !== 'function') importScripts(needle + 'needle.js');
  const [path, size, digest] = weights[key];
  runtimeBytes ??= cachedFetch(needle + 'needle.wasm').catch(error => {
    runtimeBytes = undefined;
    throw error;
  });
  const [wasm, weightsFile] = await Promise.all([
    runtimeBytes,
    cachedFetch('https://huggingface.co/' + path, size, digest, percent => self.postMessage({id, status: 'download', percent}))
  ]);
  engine = undefined;
  loaded = undefined;
  const current = await createNeedle({wasmBinary: wasm, print: () => {}, printErr: () => {}});
  const ptr = copyBytes(current, new Uint8Array(weightsFile));
  try {
    if (current._needle_load(ptr, BigInt(weightsFile.byteLength)) < 0 || !(current._needle_models() & 2)) {
      throw new Error('The device could not open the speech pack');
    }
    engine = current;
    loaded = key;
    return current;
  } finally {
    current._free(ptr);
  }
}

function decode(current, audio, language, keywords) {
  const owned = [];
  const alloc = bytes => {
    const ptr = copyBytes(current, bytes);
    owned.push(ptr);
    return ptr;
  };
  try {
    const pcm = alloc(new Uint8Array(audio.buffer, audio.byteOffset, audio.byteLength));
    const lang = language ? alloc(encoder.encode(language + '\0')) : 0;
    const hints = (keywords || []).filter(value => typeof value === 'string').slice(0, 6)
      .map(value => value.replace(/[\u0000\r\n]/gu, ' ').slice(0, 64)).join('\n');
    const hintsPtr = hints ? alloc(encoder.encode(hints + '\0')) : 0;
    const capacity = Math.max(65536, Math.ceil(audio.length / 16000) * 4096);
    const output = current._malloc(capacity);
    if (!output) throw new Error('The device ran out of memory');
    owned.push(output);
    const written = current._needle_transcribe(pcm, audio.length, lang, hintsPtr, 0, output, capacity);
    if (written < 0) throw new Error('Speech recognition could not finish this recording');
    const result = JSON.parse(current.UTF8ToString(output));
    return {words: (result.text || '').trim(), language: result.language || language || 'hi'};
  } finally {
    for (const ptr of owned) current._free(ptr);
  }
}

self.onmessage = ({data}) => {
  queue = queue.then(async () => {
    const {id, action, audio, language, keywords} = data;
    try {
      const current = await boot(language, id);
      const forced = ['en', 'mr', 'or'].includes(language) ? language : '';
      const result = action === 'warm' ? true : decode(current, audio, forced, keywords);
      self.postMessage({id, result});
    } catch (error) {
      self.postMessage({id, error: error.message || 'Speech pack unavailable'});
    }
  });
};
