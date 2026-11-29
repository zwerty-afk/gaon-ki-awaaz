import {newDraft, nextQuestion, recordAnswer, extract, correct, buildReport, reportText, text, command, answerIntent, answerChoices, locales, languageOf} from './interview.js';
import {listDrafts, putDraft, putAudio, getAudio, removeAudio} from './storage.js';
import {Recorder, model, fromFile, speak, stopSpeaking, unlockSpeech} from './voice.js';

const $ = id => document.getElementById(id);
const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const readPref = (key, fallback = '') => {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
};
const savePref = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};

let draft = newDraft();
let mode = 'idle';
let prompt = '';
let tab = 'transcript';
let question;
let unclear = {key: '', count: 0};
let handsFree = false;
let speechToken = 0;
let activeNative;
let nativeFinal = '';
let interim = '';
let turnId = '';
let turnStart;
let checkpointing = false;
let warm = false;
let preview = null;
let processed = false;
let warning = '';
let deskCode = '';
let voicePaused = false;
let desk = {email: false, extraction: false};
let prefs = {
  language: readPref('field-language', 'hi'), engine: readPref('field-engine', 'local'),
  publication: readPref('field-publication', 'auto'), whatsapp: readPref('field-whatsapp'), email: readPref('field-email')
};

const progressSteps = Array.from(document.querySelectorAll('#report-steps li'));
const phaseStep = {interview: 1, review: 2, correction: 2, approved: 3, confirm: 3};
const shortcutCopy = {
  en: '“Pause” · “Read again” · “Save”',
  hi: '“रुको” · “दोबारा सुनाओ” · “सेव करो”',
  mr: '“थांबा” · “पुन्हा वाचा” · “जतन करा”',
  or: '“ଅପେକ୍ଷା କରନ୍ତୁ” · “ପୁଣି ପଢ଼ନ୍ତୁ” · “ସେଭ୍ କରନ୍ତୁ”'
};

const quickLabels = {
  en: {yes: 'Yes', no: 'No', skip: 'Skip'},
  hi: {yes: 'हाँ', no: 'नहीं', skip: 'अगला सवाल'},
  mr: {yes: 'हो', no: 'नाही', skip: 'पुढचा प्रश्न'},
  or: {yes: 'ହଁ', no: 'ନା', skip: 'ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ'}
};
const unclearNotice = {
  en: 'That answer was unclear, so the detail was left unconfirmed.',
  hi: 'जवाब साफ़ नहीं था, इसलिए इस जानकारी की पुष्टि नहीं की गई।',
  mr: 'उत्तर स्पष्ट नव्हते. या तपशिलाची पुष्टी झाली नाही.',
  or: 'ଉତ୍ତର ସ୍ପଷ୍ଟ ନଥିଲା। ଏହି ତଥ୍ୟର ପୁଷ୍ଟି ହୋଇନାହିଁ।'
};

const status = {
  idle: ['Ready', 'Tap to start reporting'], opening: ['Getting ready', 'Opening microphone'],
  listening: ['Listening', 'Speak now'], thinking: ['Understanding', 'Working on your recording'],
  clarifying: ['Clarifying', 'One question at a time'], generating: ['Generating', 'Putting your report together'],
  reading: ['Reading aloud', 'Listen to your report'], reviewing: ['Review', 'Verify your report'],
  correcting: ['Correcting', 'Tell us what changed'], approved: ['Approved', 'Ready for your editor'],
  confirming: ['Confirming', 'Confirm delivery'], sending: ['Sending', 'Sending to your editor'],
  paused: ['Paused', 'Microphone paused'], pending: ['Saved audio', 'Recording needs transcription'],
  speaking: ['Speaking', 'Listen to the prompt'], saved: ['Saved', 'Draft saved on this device']
};

function state(next, message = prompt) {
  mode = next;
  prompt = message;
  render();
}

function warn(message) {
  warning = message;
  render();
}

function persist() {
  if (!draft.account && !draft.pending && !draft.dialogue.some(turn => turn.who === 'reporter')) return Promise.resolve();
  return putDraft(draft).then(refreshDrafts).catch(() => {
    warning = 'Browser storage is unavailable. Keep this tab open and download your brief when ready.';
    render();
  });
}

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function action(label, run, secondary = false) {
  const button = element('button', label, secondary ? 'button secondary' : 'button');
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}

for (const size of [8, 13, 21, 12, 27, 34, 20, 12, 24, 37, 29, 15, 34, 45, 29, 15, 24, 41, 26, 11, 24, 31, 18, 12, 30, 21, 8, 17, 12, 6, 15]) {
  const bar = document.createElement('i');
  bar.style.setProperty('--bar', size);
  $('wave').append(bar);
}

function journalEmpty(icon, heading, description) {
  const empty = element('div', '', 'empty');
  const symbol = element('span', icon);
  symbol.setAttribute('aria-hidden', 'true');
  empty.append(symbol, element('strong', heading), element('p', description));
  return empty;
}

function renderTranscript() {
  const container = $('transcript');
  container.replaceChildren();
  if (!draft.dialogue.length && !interim) {
    container.append(journalEmpty('▤', 'Your words will appear here', 'Start the microphone to build your report one conversation at a time.'));
    return;
  }
  for (const entry of draft.dialogue.slice(-70)) {
    const row = element('div', '', 'turn');
    row.append(element('small', entry.who === 'reporter' ? 'You' : 'Field desk'), element('p', entry.words));
    container.append(row);
  }
  if (interim) {
    const row = element('div', '', 'turn interim');
    row.append(element('small', 'Live caption'), element('p', interim));
    container.append(row);
  }
  container.scrollTop = container.scrollHeight;
}

function selectedTab(name) {
  tab = name;
  render();
}

function renderReport() {
  const container = $('report');
  container.replaceChildren();
  const report = draft.report;
  if (!report) {
    container.append(journalEmpty('▤', 'No brief yet', 'Your news brief will appear after the interview.'));
    return;
  }
  const item = element('article', '', 'report-card');
  item.lang = locales[publication()];
  item.append(element('small', draft.approved ? (draft.receipt ? 'EMAIL ACCEPTED' : 'APPROVED') : 'FOR REVIEW', 'dateline'));
  item.append(element('h3', report.headline), element('p', report.dateline, 'dateline'));
  for (const sentence of report.body) item.append(element('p', sentence));
  if (report.quotation) item.append(element('blockquote', report.quotation));
  const tags = element('div', '', 'tag-list');
  for (const tag of report.tags) tags.append(element('span', tag, 'chip'));
  item.append(tags);
  const buttons = element('div', '', 'report-actions');
  if (!['thinking', 'sending', 'opening', 'generating', 'reading'].includes(mode)) {
    buttons.append(action('Read again', interruptForRead, true));
    buttons.append(action('Save draft', saveFromButton, true));
    if (!draft.approved && draft.phase === 'review') buttons.append(action('Approve', approveFromButton));
    if (draft.approved && draft.phase === 'approved') {
      buttons.append(action('Email', () => confirmFromButton('email')));
      buttons.append(action('WhatsApp', () => confirmFromButton('whatsapp'), true));
      buttons.append(action('Download', download, true));
    }
    if (draft.phase === 'confirm') {
      buttons.append(action('Confirm send', sendFromButton));
      buttons.append(action('Cancel', cancelFromButton, true));
    }
  }
  item.append(buttons);
  container.append(item);
}

function render() {
  const [label, heading] = status[mode] || status.idle;
  const step = phaseStep[draft.phase] || 0;
  for (const [position, item] of progressSteps.entries()) {
    if (position === step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
    item.dataset.done = String(position < step);
  }
  $('commands').textContent = shortcutCopy[draft.phase === 'idle' ? 'en' : draft.language] || shortcutCopy.en;
  $('state').textContent = label;
  $('state').classList.toggle('live', ['listening', 'thinking'].includes(mode));
  $('prompt-title').textContent = heading;
  $('prompt').textContent = prompt || 'Tell us what happened in your own words.';
  $('prompt').lang = prompt ? locales[draft.language] : 'en';
  const recording = mode === 'listening';
  $('mic').classList.toggle('active', recording);
  $('wave').classList.toggle('active', recording || ['reading', 'speaking'].includes(mode));
  $('mic').setAttribute('aria-label', recording ? 'Finish answer' : ['speaking', 'reading'].includes(mode) ? 'Interrupt and speak' : mode === 'idle' ? 'Start a report' : 'Resume microphone');
  $('mic').disabled = ['opening', 'thinking', 'generating', 'sending', 'pending'].includes(mode);
  $('stop').hidden = !recording;
  $('pause').hidden = !recording;
  $('retry').hidden = mode !== 'pending';
  $('audio-file').disabled = ['opening', 'thinking', 'generating', 'sending', 'pending', 'listening'].includes(mode);
  $('audio-file').closest('label').hidden = $('audio-file').disabled;
  $('warning').textContent = warning;
  $('warning').hidden = !warning;
  const quick = $('quick-answers');
  const choices = ['listening', 'speaking', 'paused', 'clarifying'].includes(mode) ? answerChoices(draft, question || nextQuestion(draft)) : [];
  const choiceKey = draft.id + ':' + (question?.key || '') + ':' + choices.join(',');
  if (quick.dataset.choices !== choiceKey) {
    quick.dataset.choices = choiceKey;
    const labels = quickLabels[draft.language] || quickLabels.en;
    quick.replaceChildren(...choices.map(intent => action(labels[intent], () => chooseAnswer(intent), true)));
    quick.hidden = !choices.length;
  }
  $('new-report').hidden = draft.phase === 'idle';
  $('tab-transcript').setAttribute('aria-pressed', String(tab === 'transcript'));
  $('tab-report').setAttribute('aria-pressed', String(tab === 'report'));
  $('transcript').hidden = tab !== 'transcript';
  $('report').hidden = tab !== 'report';
  if (tab === 'transcript') renderTranscript();
  else renderReport();
}

function addTurn(who, words) {
  if (draft.dialogue.at(-1)?.who === who && draft.dialogue.at(-1)?.words === words) return;
  draft.dialogue.push({who, words});
}

function publication() {
  return prefs.publication === 'auto' ? draft.language : prefs.publication;
}

function cancelSpeech() {
  speechToken++;
  stopSpeaking();
}

function speakHere(words, language) {
  return speak(words, locales[language], recorder.context, source => {
    $('state').textContent = source === 'neural' ? 'Speaking · on-device voice' : 'Speaking · browser voice';
  });
}

async function say(words, next = 'clarifying', listen = handsFree) {
  const token = ++speechToken;
  state('speaking', words);
  await speakHere(words, draft.language);
  if (token !== speechToken) return;
  state(next, words);
  if (listen && handsFree) listenNow();
}

async function ask(next = true) {
  question = nextQuestion(draft);
  if (question?.key !== unclear.key) unclear = {key: question?.key || '', count: 0};
  if (!question) {
    if (!draft.facts.event) {
      draft.phase = 'account';
      draft.asked = draft.asked.filter(key => key !== 'event');
      return say(text(draft.language, 'event'), 'clarifying', next);
    }
    return generate(next);
  }
  draft.phase = 'interview';
  addTurn('desk', question.prompt);
  await persist();
  return say(question.prompt, 'clarifying', next);
}

function verificationPrompt() {
  return text(draft.language, 'verify');
}

async function readReport(listen = handsFree) {
  if (!draft.report) return;
  const token = ++speechToken;
  state('reading', text(draft.language, 'ready'));
  await speakHere(text(draft.language, 'ready'), draft.language);
  if (token !== speechToken) return;
  await speakHere(reportText(draft.report), publication());
  if (token !== speechToken) return;
  const approved = draft.approved;
  draft.phase = approved ? 'approved' : 'review';
  return say(approved ? text(draft.language, 'approved') : verificationPrompt(), approved ? 'approved' : 'reviewing', listen);
}

async function generate(listen = handsFree) {
  state('generating');
  draft.report = buildReport(draft, publication());
  if (!draft.report) return ask(listen);
  draft.phase = 'review';
  draft.approved = false;
  tab = 'report';
  await persist();
  return readReport(listen);
}

async function deskCall(payload) {
  const response = await fetch('/api/desk', {
    method: 'POST', headers: {'Content-Type': 'application/json', 'X-Desk-Code': deskCode},
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}

async function interpret(words, hint) {
  const answer = words.trim();
  const intent = ['interview', 'review', 'confirm'].includes(draft.phase) ? answerIntent(answer) : command(answer);
  if (!answer || /^\s*(?:\[.*\]|\(.*\)|[.?!।…♪]+)\s*$/u.test(answer)) return retryPrompt();
  if (draft.phase === 'account' && (prefs.language === 'auto' || prefs.language === 'or')) {
    draft.language = prefs.language === 'or' ? 'or' : languageOf(answer, hint, draft.language);
  }
  interim = '';
  if (intent === 'resume') {
    voicePaused = false;
    if (draft.phase === 'interview') return ask();
    return say(promptForPhase(), idleMode(), true);
  }
  if (voicePaused) return say(text(draft.language, 'resume'), 'paused');
  if (intent === 'pause') {
    voicePaused = true;
    handsFree = Boolean(recorder.context);
    return say(text(draft.language, 'resume'), 'paused', handsFree);
  }
  if (intent === 'save') {
    await persist();
    return say(text(draft.language, 'saved'), 'saved');
  }
  if (intent === 'read' && draft.report) return readReport();
  const expectsReportCommand = ['review', 'approved', 'confirm'].includes(draft.phase);
  if (expectsReportCommand && ['email', 'whatsapp', 'send'].includes(intent)) {
    if (!draft.approved) return say(verificationPrompt(), 'reviewing');
    return confirm(intent === 'send' ? 'email' : intent);
  }
  if (draft.phase === 'confirm') {
    if (intent === 'yes') return send();
    if (['no', 'skip'].includes(intent)) {
      draft.phase = 'approved';
      await persist();
      return say(text(draft.language, 'approved'), 'approved');
    }
    return say(text(draft.language, 'yesNo'), 'confirming');
  }
  if (draft.phase === 'account') {
    if (intent === 'done' && !draft.account) return say(text(draft.language, 'intro'), 'clarifying');
    draft.account = [draft.account, answer].filter(Boolean).join(' ');
    addTurn('reporter', answer);
    draft.facts = {...draft.facts, ...extract(draft.account)};
    if (!draft.facts.event && !draft.facts.source && answer.length > 12 && !intent) {
      const sentences = answer.split(/[,;।!?]+/u).map(part => part.trim()).filter(Boolean);
      if (sentences[0]?.length > 12) draft.facts.event = sentences[0].replace(/[.]+$/u, '');
    }
    if (desk.extraction && deskCode && navigator.onLine && draft.account.length <= 7000) {
      try {
        const result = await deskCall({action: 'extract', account: draft.account});
        draft.facts = {...result.fields, ...draft.facts};
      } catch {
        warn('Desk extraction unavailable. Continuing on this device.');
      }
    }
    return ask();
  }
  if (draft.phase === 'interview') {
    question ??= nextQuestion(draft);
    if (!question) return generate();
    if (!recordAnswer(draft, question, intent === 'done' ? 'skip' : answer)) return unclearAnswer(answer);
    warning = '';
    addTurn('reporter', answer);
    return ask();
  }
  if (draft.phase === 'review' || draft.phase === 'correction' || draft.phase === 'approved') {
    if (draft.phase === 'review' && intent === 'yes') return approve();
    if (['change', 'no'].includes(intent)) {
      draft.phase = 'correction';
      await persist();
      return say(text(draft.language, 'correction'), 'correcting');
    }
    if (correct(draft, answer)) {
      addTurn('reporter', answer);
      if (!draft.asked.includes('direct') && draft.facts.source) return ask();
      return generate();
    }
    if (draft.phase === 'approved') return say(text(draft.language, 'approved'), 'approved');
    return say(text(draft.language, 'correction'), 'correcting');
  }
}

async function unclearAnswer(answer = '') {
  question ||= nextQuestion(draft);
  if (!question || draft.phase !== 'interview') return say(text(draft.language, 'retry') + ' ' + promptForPhase(), idleMode());
  if (answer) addTurn('reporter', answer);
  if (unclear.key !== question.key) unclear = {key: question.key, count: 0};
  unclear.count++;
  if (unclear.count >= 2 && question.key !== 'event') {
    recordAnswer(draft, question, 'skip');
    warning = unclearNotice[draft.language] || unclearNotice.en;
    return ask();
  }
  await persist();
  const hint = answerChoices(draft, question).includes('yes') ? 'yesNo' : 'retry';
  return say(text(draft.language, hint) + ' ' + question.prompt, 'clarifying');
}

async function chooseAnswer(intent) {
  if (processed || !['listening', 'speaking', 'paused', 'clarifying'].includes(mode) ||
      !answerChoices(draft, question || nextQuestion(draft)).includes(intent)) return;
  processed = true;
  const activeTurn = turnId;
  try {
    recorder.stop();
    cancelSpeech();
    await endNative(true);
    interim = '';
    voicePaused = false;
    if (draft.pending?.id === activeTurn) {
      draft.pending = null;
      await removeAudio(activeTurn).catch(() => {});
    }
    await interpret(intent);
  } finally {
    processed = false;
  }
}

function promptForPhase() {
  if (draft.phase === 'interview') return nextQuestion(draft)?.prompt || text(draft.language, 'event');
  if (draft.phase === 'confirm') return text(draft.language, 'confirm', channelName(draft.channel));
  if (draft.phase === 'review') return verificationPrompt();
  if (draft.phase === 'correction') return text(draft.language, 'correction');
  if (draft.phase === 'approved') return text(draft.language, 'approved');
  return text(draft.language, 'intro');
}

function idleMode() {
  if (draft.phase === 'idle') return 'idle';
  if (draft.phase === 'review') return 'reviewing';
  if (draft.phase === 'correction') return 'correcting';
  if (draft.phase === 'approved') return 'approved';
  if (draft.phase === 'confirm') return 'confirming';
  return 'clarifying';
}

function downloadProgress(percent) {
  if (['opening', 'thinking', 'speaking', 'reading'].includes(mode)) {
    $('state').textContent = 'Loading speech model · ' + percent + '%';
  }
}

function usesNative() {
  return Boolean(Recognition) && (prefs.engine === 'device' || draft.language === 'or' || prefs.language === 'or');
}

function startNative() {
  nativeFinal = '';
  if (!usesNative()) return;
  const native = new Recognition();
  activeNative = native;
  native.lang = locales[prefs.language === 'auto' ? draft.language : prefs.language];
  native.interimResults = true;
  native.continuous = true;
  native.onresult = event => {
    if (activeNative !== native) return;
    nativeFinal = '';
    let live = '';
    for (const result of event.results) {
      if (result.isFinal) nativeFinal += ' ' + result[0].transcript;
      else live += ' ' + result[0].transcript;
    }
    interim = (nativeFinal + live).trim();
    if (tab === 'transcript') renderTranscript();
  };
  native.onerror = event => {
    if (activeNative !== native || ['aborted', 'no-speech'].includes(event.error)) return;
    if (draft.language === 'or') warn('Odia browser recognition is unavailable. The audio is kept on this device.');
  };
  try { native.start(); } catch {}
}

async function endNative(cancel = false) {
  const native = activeNative;
  if (!native) return '';
  if (cancel) {
    activeNative = undefined;
    try { native.abort(); } catch {}
    return '';
  }
  await new Promise(resolve => {
    const timer = setTimeout(resolve, 800);
    native.onend = () => {
      clearTimeout(timer);
      resolve();
    };
    try { native.stop(); } catch {
      clearTimeout(timer);
      resolve();
    }
  });
  activeNative = undefined;
  return nativeFinal.trim() || interim.trim();
}

function listenNow() {
  if (!recorder.context || recorder.active || !handsFree) return;
  interim = '';
  preview = null;
  turnId = crypto.randomUUID();
  turnStart = Date.now();
  state(voicePaused ? 'paused' : 'listening');
  recorder.start(draft.phase === 'account');
  startNative();
}

function checkpoint(samples) {
  const id = turnId;
  const target = draft;
  if (!id || checkpointing || target.pending?.id === id && !recorder.active) return;
  checkpointing = true;
  const pending = {id, draftId: target.id, samples, language: languageForAudio(), time: turnStart};
  target.pending = {id};
  putAudio(pending).then(persist).catch(() => {}).finally(() => { checkpointing = false; });
  if (warm && !usesNative() && !preview) {
    preview = model('transcribe', {audio: samples, language: pending.language}).then(result => {
      if (recorder.active && turnId === id && result.words) {
        interim = result.words;
        if (tab === 'transcript') renderTranscript();
      }
    }).catch(() => {}).finally(() => { preview = null; });
  }
}

const recorder = new Recorder({
  level: amount => $('wave').style.setProperty('--level', String(Math.min(1.3, Math.max(0.2, amount * 21)))),
  checkpoint,
  stop: finishTurn,
  silent: async () => {
    recorder.stop();
    await endNative(true);
    handsFree = false;
    recorder.close();
    state('paused', promptForPhase());
    warn('No clear speech was captured. Tap the microphone to continue.');
  }
});

function languageForAudio() {
  return prefs.language === 'auto' ? (draft.phase === 'account' ? '' : draft.language) : prefs.language;
}

async function prepareMic() {
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.AudioWorkletNode) {
    warn('Microphone access requires a supported browser on HTTPS or localhost.');
    return false;
  }
  state('opening');
  try {
    await recorder.open();
    return true;
  } catch {
    state(idleMode(), promptForPhase());
    warn('Could not open the microphone. Check browser permissions or use an audio recording.');
    return false;
  }
}

async function mic() {
  if (recorder.active && voicePaused) {
    recorder.stop();
    await endNative(true);
    voicePaused = false;
    return listenNow();
  }
  if (recorder.active) return finishTurn();
  if (['thinking', 'generating', 'sending', 'opening', 'pending'].includes(mode)) return;
  const interrupted = ['reading', 'speaking'].includes(mode);
  voicePaused = false;
  cancelSpeech();
  warning = '';
  if (!await prepareMic()) return;
  handsFree = true;
  if (!warm && !usesNative()) {
    model('warm', {language: languageForAudio()}, downloadProgress).then(() => { warm = true; }).catch(() => {});
  }
  if (draft.phase === 'idle') {
    draft.phase = 'account';
    draft.language = prefs.language === 'auto' ? 'hi' : prefs.language;
    const intro = text(draft.language, 'intro');
    addTurn('desk', intro);
    return say(intro, 'clarifying', true);
  }
  if (interrupted || mode === 'opening') prompt = promptForPhase();
  listenNow();
}

async function finishTurn() {
  if (!recorder.active || processed) return;
  processed = true;
  const samples = recorder.stop();
  const id = turnId;
  state('thinking');
  const spoken = await endNative();
  if (!samples && !spoken) {
    processed = false;
    return retryPrompt();
  }
  try {
    await processAudio({id, draftId: draft.id, samples, language: languageForAudio(), time: turnStart}, spoken);
  } finally {
    processed = false;
  }
}

async function retryPrompt() {
  interim = '';
  return unclearAnswer();
}

async function processAudio(record, spoken = '') {
  draft.pending = {id: record.id};
  if (record.samples) await putAudio(record).catch(() => {});
  await persist();
  state('thinking', 'Turning your recording into text.');
  let words = spoken;
  let language = record.language;
  if (!words) {
    try {
      if (language === 'or') throw new Error('Odia browser recognition is needed for this prototype.');
      if (preview) await preview;
      if (!record.samples || record.samples.length < 2400) throw new Error('No clear audio was captured.');
      const result = await model('transcribe', {audio: record.samples, language}, downloadProgress);
      words = result.words;
      language = result.language;
      warm = true;
    } catch {
      handsFree = false;
      recorder.close();
      state('pending', 'Your audio is saved on this device.');
      warn(language === 'or' ? 'Odia needs a live browser speech turn. Start a new report or switch language to try this recording.' : 'Speech processing could not finish. Reconnect and retry the saved audio.');
      return;
    }
  }
  const previous = draft.pending;
  draft.pending = null;
  const followup = interpret(words, language);
  await persist();
  if (previous) removeAudio(previous.id).catch(() => {});
  return followup;
}

async function retryAudio() {
  if (mode !== 'pending' || !draft.pending) return;
  const record = await getAudio(draft.pending.id).catch(() => null);
  if (!record) {
    draft.pending = null;
    state(idleMode(), promptForPhase());
    warn('Saved audio is unavailable. Please record that answer again.');
    return persist();
  }
  if (prefs.language !== 'or' && record.language === 'or') record.language = prefs.language === 'auto' ? '' : prefs.language;
  warning = '';
  await processAudio(record);
}

async function importAudio(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || mode === 'pending') return;
  cancelSpeech();
  unlockSpeech();
  if (file.size > 24 * 1024 * 1024) {
    state(idleMode(), promptForPhase());
    return warn('Choose an audio file smaller than 24 MB.');
  }
  handsFree = false;
  warning = '';
  state('thinking', 'Opening the recording.');
  try {
    const audio = await fromFile(file);
    if (audio.length > 16000 * 120) throw new Error('Use a recording of two minutes or less.');
    if (draft.phase === 'idle') {
      draft.phase = 'account';
      draft.language = prefs.language === 'auto' ? 'hi' : prefs.language;
    }
    await processAudio({id: crypto.randomUUID(), draftId: draft.id, samples: audio, language: languageForAudio(), time: Date.now()});
  } catch (error) {
    state(idleMode(), promptForPhase());
    warn(error.message || 'This audio format could not be opened.');
  }
}

async function pauseMic() {
  handsFree = false;
  const pendingId = turnId;
  recorder.stop();
  recorder.close();
  await endNative(true);
  if (pendingId && draft.pending?.id === pendingId) {
    draft.pending = null;
    await removeAudio(pendingId).catch(() => {});
    await persist();
  }
  interim = '';
  state('paused', promptForPhase());
}

async function approve() {
  draft.approved = true;
  draft.phase = 'approved';
  await persist();
  return say(text(draft.language, 'approved'), 'approved');
}

function channelName(channel) {
  return channel === 'whatsapp' ? 'WhatsApp' : 'Email';
}

async function confirm(channel) {
  if (!draft.report || !draft.approved) return;
  draft.phase = 'confirm';
  draft.channel = channel;
  await persist();
  return say(text(draft.language, 'confirm', channelName(channel)), 'confirming');
}

async function send() {
  if (!draft.approved || draft.phase !== 'confirm' || !draft.report) return;
  const channel = draft.channel;
  const brief = draft.report;
  const words = reportText(brief);
  draft.phase = 'approved';
  state('sending', 'Preparing your approved report.');
  if (channel === 'email' && desk.email && deskCode) {
    if (draft.receipt) return say('The email provider already accepted this version.', 'approved');
    try {
      const result = await deskCall({action: 'email', subject: brief.headline.slice(0, 220), text: words});
      draft.receipt = result.receipt;
      await persist();
      return say('The email provider accepted your report. Inbox delivery has not been confirmed.', 'approved');
    } catch (error) {
      warn(error.message || 'Email sending failed.');
    }
  }
  const phone = prefs.whatsapp.replace(/\D/g, '');
  const canUseMail = /^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/u.test(prefs.email);
  const mail = 'mailto:' + (canUseMail ? encodeURIComponent(prefs.email).replace('%40', '@') : '') +
    '?subject=' + encodeURIComponent(brief.headline) + '&body=' + encodeURIComponent(words);
  const whats = 'https://wa.me/' + (/^[1-9][0-9]{7,14}$/.test(phone) ? phone : '') + '?text=' + encodeURIComponent(words);
  await persist();
  handsFree = false;
  recorder.close();
  const message = channel === 'whatsapp' ? 'Opening a WhatsApp draft. Confirm the recipient and send it from WhatsApp.' :
    'Opening an email draft. Confirm the recipient and send it from your mail app.';
  const link = element('a', 'Open ' + channelName(channel) + ' draft', 'button');
  link.href = channel === 'whatsapp' ? whats : mail;
  if (channel === 'whatsapp') {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  const finish = say(message, 'approved', false);
  link.click();
  if (tab === 'report') $('report').append(link);
  await finish;
  if (tab === 'report') $('report').append(link);
}

async function stopForButton() {
  recorder.stop();
  await endNative(true);
  cancelSpeech();
  interim = '';
  handsFree = false;
}

async function interruptForRead() {
  unlockSpeech();
  await stopForButton();
  return readReport(false);
}

async function approveFromButton() {
  await stopForButton();
  return approve();
}

async function confirmFromButton(channel) {
  await stopForButton();
  return confirm(channel);
}

async function sendFromButton() {
  await stopForButton();
  return send();
}

async function cancelFromButton() {
  await stopForButton();
  draft.phase = 'approved';
  await persist();
  return say(text(draft.language, 'approved'), 'approved', false);
}

async function saveFromButton() {
  await stopForButton();
  await persist();
  return say(text(draft.language, 'saved'), 'saved', false);
}

function download() {
  const url = URL.createObjectURL(new Blob([reportText(draft.report)], {type: 'text/plain;charset=utf-8'}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'gaon-ki-awaaz-' + draft.id.slice(0, 8) + '.txt';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function refreshDrafts() {
  const saved = await listDrafts().catch(() => []);
  saved.sort((a, b) => b.created.localeCompare(a.created));
  $('draft-count').textContent = String(saved.length);
  const root = $('draft-list');
  root.replaceChildren();
  if (!saved.length) {
    root.append(journalEmpty('▤', 'No drafts on this device', 'Record a voice report to start your notebook.'));
    return;
  }
  for (const entry of saved) {
    const button = element('button', '', 'draft-entry');
    button.append(element('strong', entry.report?.headline || entry.account.slice(0, 70) || 'Saved recording'));
    const stamp = new Date(entry.created).toLocaleString();
    button.append(element('small', stamp + (entry.pending ? ' · Audio pending' : entry.approved ? ' · Approved' : ' · In progress')));
    button.addEventListener('click', () => loadDraft(entry.id));
    root.append(button);
  }
}

function view(drafts) {
  $('workspace').hidden = drafts;
  $('drafts-view').hidden = !drafts;
  $('view-name').textContent = drafts ? 'My drafts' : 'Voice reporter';
  $('nav-drafts').classList.toggle('current', drafts);
  $('nav-report').classList.toggle('current', !drafts);
  if (drafts) refreshDrafts();
}

async function loadDraft(id) {
  if (['opening', 'sending', 'thinking', 'generating'].includes(mode)) return;
  await stopForButton();
  recorder.close();
  const entries = await listDrafts().catch(() => []);
  draft = entries.find(entry => entry.id === id) || newDraft();
  question = undefined;
  unclear = {key: '', count: 0};
  warning = '';
  view(false);
  tab = draft.report ? 'report' : 'transcript';
  state(draft.pending ? 'pending' : idleMode(), draft.pending ? 'Retry the audio saved to this device.' : promptForPhase());
}

async function startOver() {
  if (['opening', 'sending', 'thinking', 'generating'].includes(mode)) return;
  await stopForButton();
  recorder.close();
  await persist();
  draft = newDraft();
  question = undefined;
  unclear = {key: '', count: 0};
  tab = 'transcript';
  warning = '';
  state('idle', '');
}

function settings() {
  $('engine').value = prefs.engine;
  $('publication').value = prefs.publication;
  $('whatsapp-number').value = prefs.whatsapp;
  $('editor-email').value = prefs.email;
  $('desk-code').value = deskCode;
  $('settings-dialog').showModal();
}

$('settings-dialog').addEventListener('close', () => {
  if ($('settings-dialog').returnValue !== 'save') return;
  const previousPublication = prefs.publication;
  prefs.engine = $('engine').value;
  prefs.publication = $('publication').value;
  prefs.whatsapp = $('whatsapp-number').value.trim();
  prefs.email = $('editor-email').value.trim();
  deskCode = $('desk-code').value;
  for (const key of ['engine', 'publication', 'whatsapp', 'email']) savePref('field-' + key, prefs[key]);
  if (draft.report && previousPublication !== prefs.publication) {
    draft.report = buildReport(draft, publication());
    draft.approved = false;
    draft.receipt = '';
    draft.phase = 'review';
    persist();
    state('reviewing', verificationPrompt());
  }
});

function network() {
  $('network').textContent = navigator.onLine ? 'On-device workspace' : 'Offline · drafts saved locally';
}

$('mic').addEventListener('click', mic);
$('stop').addEventListener('click', finishTurn);
$('pause').addEventListener('click', pauseMic);
$('retry').addEventListener('click', retryAudio);
$('new-report').addEventListener('click', startOver);
$('settings').addEventListener('click', settings);
$('nav-report').addEventListener('click', () => view(false));
$('nav-drafts').addEventListener('click', () => view(true));
$('tab-transcript').addEventListener('click', () => selectedTab('transcript'));
$('tab-report').addEventListener('click', () => selectedTab('report'));
$('audio-file').addEventListener('click', unlockSpeech);
$('audio-file').addEventListener('change', importAudio);
$('language').value = prefs.language;
$('language').addEventListener('change', event => {
  prefs.language = event.target.value;
  savePref('field-language', prefs.language);
  if (['idle', 'account'].includes(draft.phase)) draft.language = prefs.language === 'auto' ? 'hi' : prefs.language;
  if (prefs.language === 'or') {
    warn(Recognition ? 'Odia live recognition uses your browser speech service, which may process audio online.' :
      'Odia live speech needs a browser with speech recognition, such as Chrome.');
  } else if (mode === 'idle') {
    warn('');
  }
});
globalThis.addEventListener('online', () => {
  network();
  if (mode === 'pending' && draft.pending && prefs.language !== 'or') retryAudio();
});
globalThis.addEventListener('offline', network);
globalThis.addEventListener('pagehide', () => {
  recorder.close();
  cancelSpeech();
});
globalThis.speechSynthesis?.getVoices();
fetch('/api/desk').then(response => response.json()).then(value => { desk = value; }).catch(() => {});
navigator.serviceWorker?.register('/sw.js').catch(() => {});
network();
refreshDrafts();
render();
