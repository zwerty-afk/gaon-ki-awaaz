const cacheName = 'gaon-notebook-v15';
const runtimeCache = 'gaon-public-runtime-v1';
const files = ['/', '/app.js', '/field.css', '/interview.js', '/voice.js', '/models.js', '/hindi-model.js', '/narration.js', '/storage.js', '/audio-worklet.js', '/practice.m4a'];
const promptKeys = ['intro','event','place','time','witness','impact','impactWitness','impactSource','source','ready','verify','correction','retry','yesNo','approved','checkPlace','checkImpact','timeHint','direct','quote','saved','resume','confirmEmail','confirmWhatsApp','practiceApproved'];
files.push(...promptKeys.map(key => '/prompt-hi-' + key + '.m4a'));
const libraryPaths = [
  '/npm/ninada@5.1.2/',
  '/npm/@sherpaw/asr@0.3.0/',
  '/npm/onnxruntime-web@1.31.1/',
  '/gh/udgamlabs/shruti@68a8d77e88e58ed1201cc20a9c4adc5d9750723f/'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('gaon-notebook-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

async function runtime(request) {
  const cache = await caches.open(runtimeCache);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') await cache.put(request, response.clone()).catch(() => {});
  return response;
}

self.addEventListener('fetch', event => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.origin === 'https://cdn.jsdelivr.net' && libraryPaths.some(path => url.pathname.startsWith(path))) {
    event.respondWith(runtime(request));
    return;
  }
  if (url.origin !== self.location.origin || !files.includes(url.pathname)) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(cacheName).then(cache => cache.put(request, copy)).catch(() => {});
    }
    return response;
  }).catch(() => caches.match(request)));
});
