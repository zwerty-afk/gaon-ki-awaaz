import test from 'node:test';
import assert from 'node:assert/strict';
import {Recorder, speak, speakReport, speechWave, stopSpeaking} from '../public/voice.js';

test('brief yes or no responses survive microphone silence detection', t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const speech = new Float32Array(4096).fill(0.08);
  const silence = new Float32Array(4096);
  const recorder = new Recorder({
    level() {},
    stop() { captured = recorder.stop(); },
    silent() { captured = null; recorder.stop(); }
  });
  let captured;
  recorder.context = {sampleRate: 48000};
  const capture = profile => {
    captured = undefined;
    recorder.stream = {getAudioTracks: () => [], getTracks: () => []};
    recorder.start(profile);
    now += 86;
    recorder.receive(speech);
    for (let frame = 0; frame < 60 && recorder.active; frame++) {
      now += 86;
      recorder.receive(silence);
    }
    return captured;
  };
  assert.ok(capture('yes-no').length > 1500);
  assert.equal(capture('account'), null);
});

test('spoken PCM is encoded as an audible mono WAV without clipping', async () => {
  const blob = speechWave(Float32Array.of(-0.08, 0, 0.08, NaN), 24000);
  const bytes = await blob.arrayBuffer();
  const header = new DataView(bytes);
  assert.equal(blob.type, 'audio/wav');
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), 'RIFF');
  assert.equal(header.getUint32(24, true), 24000);
  assert.equal(header.getUint16(22, true), 1);
  assert.equal(header.getUint32(40, true), 8);
  assert.equal(header.getInt16(44, true), -13107);
  assert.equal(header.getInt16(48, true), 13107);
  assert.equal(header.getInt16(50, true), 0);
});

test('generated speech enters and leaves playback at zero without a sharp edge', async () => {
  const samples = new Float32Array(2400).fill(0.15);
  const wave = new DataView(await speechWave(samples, 24000).arrayBuffer());
  const frame = index => wave.getInt16(44 + index * 2, true);
  assert.equal(frame(0), 0);
  assert.equal(frame(samples.length - 1), 0);
  assert.ok(frame(20) > 0 && frame(20) < frame(200));
  assert.equal(frame(600), Math.round(0.75 * 32767));
});

test('blocked autoplay offers a prepared player, and playback completes on the media event', async t => {
  const element = new EventTarget();
  element.hidden = true;
  element.dataset = {};
  element.pause = () => {};
  element.play = async () => { throw new DOMException('Autoplay blocked', 'NotAllowedError'); };
  t.mock.method(globalThis.URL, 'createObjectURL', () => 'blob:voice-test');
  t.mock.method(globalThis.URL, 'revokeObjectURL', () => {});
  const oldDocument = globalThis.document;
  const oldWorker = globalThis.Worker;
  let synthesisRequests = 0;
  let lastRequest;
  globalThis.document = {getElementById: () => element};
  globalThis.Worker = class {
    postMessage(request) {
      synthesisRequests++;
      lastRequest = request;
      queueMicrotask(() => this.onmessage({data: {id: request.id, result: {audio: new Float32Array(2000), rate: 24000, compact: true}}}));
    }
  };
  try {
    assert.equal(await speak('पहला प्रश्न', 'hi-IN', 'compact'), false);
    assert.equal(element.hidden, false);
    assert.equal(element.dataset.replay, 'true');
    assert.equal(element.src, 'blob:voice-test');
    let source;
    element.play = async () => {
      element.dispatchEvent(new Event('playing'));
      element.dispatchEvent(new Event('ended'));
    };
    assert.equal(await speak('अगला प्रश्न', 'hi-IN', 'compact', value => { source = value; }), true);
    assert.equal(source, 'compact');
    assert.equal(element.hidden, true);
    assert.equal(element.dataset.replay, undefined);

    const requestsBeforeClip = synthesisRequests;
    const clip = '/prompt-hi-checkPlace.m4a';
    assert.equal(await speak('क्या रामपुर सही है?', 'hi-IN', 'compact', value => { source = value; }, clip), true);
    assert.equal(element.src, clip);
    assert.equal(source, 'neural');
    element.play = async () => { throw new DOMException('Audio unavailable', 'NotSupportedError'); };
    assert.equal(await speak('क्या रामपुर सही है?', 'hi-IN', 'compact', undefined, clip), false);
    assert.equal(synthesisRequests, requestsBeforeClip);

    element.play = async () => { throw new DOMException('Autoplay blocked', 'NotAllowedError'); };
    let showPlay;
    const needsPlay = new Promise(resolve => { showPlay = resolve; });
    let completed = false;
    const reading = speakReport('रामपुर · पुल गिरा\n\nदो लोग घायल हुए।', 'hi-IN', 'compact', () => {}, showPlay);
    reading.then(result => { completed = result; });
    await needsPlay;
    assert.equal(lastRequest.action, 'voice-report');
    assert.deepEqual(lastRequest.sections, ['रामपुर, पुल गिरा', 'दो लोग घायल हुए।']);
    assert.equal(lastRequest.compact, false);
    assert.equal(completed, false);
    assert.equal(element.hidden, false);
    element.dispatchEvent(new Event('playing'));
    element.dispatchEvent(new Event('ended'));
    assert.equal(await reading, true);
  } finally {
    stopSpeaking();
    globalThis.document = oldDocument;
    globalThis.Worker = oldWorker;
  }
});
