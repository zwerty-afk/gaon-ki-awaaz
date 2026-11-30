import {newDraft, nextQuestion, recordAnswer, extract, correct, buildReport, reportText, text, command, answerIntent, answerChoices, locales, languageOf, evidenceRows, correctField} from './interview.js';
import {listDrafts, putDraft, putAudio, getAudio, removeAudio} from './storage.js';
import {Recorder, model, fromFile, speak, speakReport, stopSpeaking} from './voice.js';

const $ = id => document.getElementById(id);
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
let micRequest = 0;
let desk = {email: false, extraction: false};
let prefs = {
  language: readPref('field-language', 'hi-precise'), quality: readPref('field-quality', 'studio'),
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

const factLabels = {
  en: {event: 'Incident', place: 'Place', time: 'Time', impact: 'Impact', source: 'Source', quote: 'Quotation'},
  hi: {event: 'घटना', place: 'स्थान', time: 'समय', impact: 'असर', source: 'स्रोत', quote: 'उद्धरण'},
  mr: {event: 'घटना', place: 'ठिकाण', time: 'वेळ', impact: 'परिणाम', source: 'स्रोत', quote: 'उद्धरण'},
  or: {event: 'ଘଟଣା', place: 'ସ୍ଥାନ', time: 'ସମୟ', impact: 'ପ୍ରଭାବ', source: 'ଉତ୍ସ', quote: 'ଉଦ୍ଧୃତି'}
};

const practiceApproved = {
  en: 'Practice brief approved. You can save or download it. Start a new report to send a story to your editor.',
  hi: 'अभ्यास रिपोर्ट मंज़ूर है। इसे सेव या डाउनलोड करें। संपादक को खबर भेजने के लिए नई रिकॉर्डिंग शुरू करें।',
  mr: 'सरावाचा मसुदा मंजूर झाला. तो जतन किंवा डाउनलोड करा. संपादकाला बातमी पाठवण्यासाठी नवीन अहवाल सुरू करा.',
  or: 'ଅଭ୍ୟାସ ଖବର ଅନୁମୋଦିତ। ଏହାକୁ ସେଭ୍ କିମ୍ବା ଡାଉନଲୋଡ୍ କରନ୍ତୁ।'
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
  idle: ['Ready', 'Tap to start reporting'], opening: ['Getting ready', 'Allow microphone access'],
  listening: ['Listening', 'Speak now'], thinking: ['Understanding', 'Working on your recording'],
  clarifying: ['Clarifying', 'One question at a time'], generating: ['Generating', 'Putting your report together'],
  reading: ['Report audio', 'Listen to your report'], reviewing: ['Review', 'Verify your report'],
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

function factCorrectionPrompt(key) {
  const label = factLabels[draft.language]?.[key] || factLabels.en[key];
  const prompts = {en: 'Say the corrected detail', hi: 'सही जानकारी बोलें', mr: 'योग्य तपशील सांगा', or: 'ସଠିକ୍ ସୂଚନା କୁହନ୍ତୁ'};
  return label + ' · ' + (prompts[draft.language] || prompts.en);
}

function renderFacts() {
  const container = $('facts-sheet');
  container.replaceChildren();
  if (!draft.account) {
    container.append(journalEmpty('◇', 'Facts appear after recording', 'Review the place, time, impact, and sources before approving your brief.'));
    return;
  }
  const list = element('dl', '', 'fact-list');
  const editable = draft.report && !['opening', 'thinking', 'generating', 'sending', 'listening'].includes(mode);
  for (const fact of evidenceRows(draft)) {
    const row = element('div', '', 'fact-row');
    const label = factLabels[draft.language]?.[fact.key] || factLabels.en[fact.key];
    const value = element('dd', fact.value || '—');
    const status = element('small', fact.confirmed ? 'Confirmed' : fact.skipped ? 'Unavailable' : fact.value ? 'Needs verification' : 'Pending', 'fact-status');
    status.dataset.verified = String(fact.confirmed);
    value.append(status);
    row.append(element('dt', label), value);
    if (editable) {
      const edit = action('Correct', () => beginFactCorrection(fact.key), true);
      edit.className = 'text-button';
      edit.setAttribute('aria-label', 'Correct ' + fact.key);
      row.append(edit);
    }
    list.append(row);
  }
  container.append(element('p', 'Review original wording and confirm corrections by voice.', 'notebook-guide'), list);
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
  const label = draft.approved ? (draft.receipt ? 'EMAIL ACCEPTED' : 'APPROVED') : 'FOR REVIEW';
  item.append(element('small', (draft.practice ? 'PRACTICE RECORDING · ' : '') + label, 'dateline'));
  item.append(element('h3', report.headline), element('p', report.dateline, 'dateline'));
  for (const sentence of report.body) item.append(element('p', sentence));
  if (report.quotation) item.append(element('blockquote', report.quotation));
  const tags = element('div', '', 'tag-list');
  for (const tag of report.tags) tags.append(element('span', tag, 'chip'));
  item.append(tags);
  const buttons = element('div', '', 'report-actions');
  if (!['thinking', 'sending', 'opening', 'generating', 'reading'].includes(mode)) {
    buttons.append(action('Read report', interruptForRead, true));
    buttons.append(action('Save draft', saveFromButton, true));
    if (!draft.approved && draft.phase === 'review') buttons.append(action('Approve', approveFromButton));
    if (draft.approved && draft.phase === 'approved') {
      if (!draft.practice) {
        buttons.append(action('Email', () => confirmFromButton('email')));
        buttons.append(action('WhatsApp', () => confirmFromButton('whatsapp'), true));
      }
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
  $('record-time').hidden = !recording;
  $('stop').hidden = !recording;
  $('repeat').hidden = !prompt || !['clarifying', 'paused', 'correcting', 'reviewing'].includes(mode);
  $('practice').hidden = draft.phase !== 'idle' || mode !== 'idle';
  $('pause').hidden = !recording;
  $('retry').hidden = mode !== 'pending';
  $('cancel-mic').hidden = mode !== 'opening';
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
  $('tab-facts').setAttribute('aria-pressed', String(tab === 'facts'));
  $('transcript').hidden = tab !== 'transcript';
  $('report').hidden = tab !== 'report';
  $('facts-sheet').hidden = tab !== 'facts';
  if (tab === 'transcript') renderTranscript();
  else if (tab === 'facts') renderFacts();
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

const bundledQuestions = ['intro','event','place','time','witness','impact','impactWitness','impactSource','source','ready','verify','correction','retry','yesNo','approved','saved','resume'];

function questionClip(words, language) {
  if (language !== 'hi') return;
  let key = bundledQuestions.find(candidate => text(language, candidate) === words);
  if (!key && draft.phase === 'interview') {
    const current = question || nextQuestion(draft);
    if (current?.prompt === words) key = current.key === 'time' && draft.facts.time ? 'timeHint' : current.key;
  }
  if (!key && draft.phase === 'confirm' && words === promptForPhase()) {
    key = draft.channel === 'whatsapp' ? 'confirmWhatsApp' : 'confirmEmail';
  }
  if (!key && draft.phase === 'correction' && draft.correctionField && words === factCorrectionPrompt(draft.correctionField)) key = 'correction';
  if (!key && draft.practice && words === practiceApproved.hi) key = 'practiceApproved';
  if (key) return '/prompt-hi-' + key + '.m4a';
}

function speakHere(words, language) {
  return speak(words, locales[language], prefs.quality, source => {
    $('state').textContent = source === 'neural' ? 'Speaking · local voice' : 'Speaking · quick local voice';
  }, questionClip(words, language));
}

async function say(words, next = 'clarifying', listen = handsFree, spoken = words) {
  const token = ++speechToken;
  processed = false;
  state('speaking', words);
  const played = await speakHere(spoken, draft.language);
  if (token !== speechToken) return;
  if (!played && !warning) warning = $('speech-output').hidden ? 'Use Hear question again if sound did not start.' : 'Tap Play to hear the voice prompt.';
  state(next, words);
  if (listen && handsFree && $('speech-output').hidden) listenNow();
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

function approvalPrompt() {
  return draft.practice ? (practiceApproved[draft.language] || practiceApproved.en) : text(draft.language, 'approved');
}

function verificationPrompt() {
  return text(draft.language, 'verify');
}

async function readReport(listen = handsFree) {
  if (!draft.report) return;
  const token = ++speechToken;
  warning = '';
  state('reading', draft.language === 'hi' ? 'पूरी खबर का ऑडियो तैयार हो रहा है…' : 'Preparing the full report audio…');
  const played = await speakReport(reportText(draft.report), locales[publication()], prefs.quality, () => {
    if (token !== speechToken) return;
    warning = '';
    state('reading', draft.language === 'hi' ? 'पूरी खबर सुनिए।' : 'The full report is playing.');
    $('state').textContent = 'Reading aloud';
  }, () => {
    if (token === speechToken) warn(draft.language === 'hi' ? 'पूरी खबर सुनने के लिए प्ले दबाएँ।' : 'Press Play to hear the full report.');
  });
  if (token !== speechToken) return;
  const approved = draft.approved;
  const next = approved ? 'approved' : 'reviewing';
  if (!played) {
    warning = 'The report audio could not load. Select Read report to try again.';
    state(next, approved ? approvalPrompt() : verificationPrompt());
    return;
  }
  draft.phase = approved ? 'approved' : 'review';
  return say(approved ? approvalPrompt() : verificationPrompt(), next, listen);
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
  if (draft.phase === 'account' && prefs.language === 'auto' && !draft.practice) {
    draft.language = languageOf(answer, hint, draft.language);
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
    if (draft.practice) return say(approvalPrompt(), 'approved');
    return confirm(intent === 'send' ? 'email' : intent);
  }
  if (draft.phase === 'confirm') {
    if (intent === 'yes') return send();
    if (['no', 'skip'].includes(intent)) {
      draft.phase = 'approved';
      await persist();
      return say(approvalPrompt(), 'approved');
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
    const corrected = draft.correctionField ? correctField(draft, draft.correctionField, answer) : correct(draft, answer);
    if (corrected) {
      addTurn('reporter', answer);
      if (!draft.asked.includes('direct') && draft.facts.source) return ask();
      return generate();
    }
    if (draft.phase === 'approved') return say(approvalPrompt(), 'approved');
    return say(draft.correctionField ? factCorrectionPrompt(draft.correctionField) : text(draft.language, 'correction'), 'correcting');
  }
}

async function unclearAnswer(answer = '') {
  question ||= nextQuestion(draft);
  if (!question || draft.phase !== 'interview') {
    const retry = text(draft.language, 'retry');
    return say(retry + ' ' + promptForPhase(), idleMode(), handsFree, retry);
  }
  if (answer) addTurn('reporter', answer);
  if (unclear.key !== question.key) unclear = {key: question.key, count: 0};
  unclear.count++;
  if (unclear.count >= 2 && question.key !== 'event') {
    recordAnswer(draft, question, 'skip');
    warning = unclearNotice[draft.language] || unclearNotice.en;
    return ask();
  }
  await persist();
  const hint = text(draft.language, answerChoices(draft, question).includes('yes') ? 'yesNo' : 'retry');
  return say(hint + ' ' + question.prompt, 'clarifying', handsFree, hint);
}

async function chooseAnswer(intent) {
  if (processed || !['listening', 'speaking', 'paused', 'clarifying'].includes(mode) ||
      !answerChoices(draft, question || nextQuestion(draft)).includes(intent)) return;
  processed = true;
  const activeTurn = turnId;
  state('thinking', 'Saving your answer.');
  try {
    recorder.stop();
    cancelSpeech();
    interim = '';
    voicePaused = false;
    if (draft.pending?.id === activeTurn) {
      draft.pending = null;
      await removeAudio(activeTurn).catch(() => {});
    }
    await interpret(quickLabels[draft.language]?.[intent] || intent);
  } finally {
    processed = false;
  }
}

function promptForPhase() {
  if (draft.phase === 'interview') return nextQuestion(draft)?.prompt || text(draft.language, 'event');
  if (draft.phase === 'confirm') return text(draft.language, 'confirm', channelName(draft.channel));
  if (draft.phase === 'review') return verificationPrompt();
  if (draft.phase === 'correction') return draft.correctionField ? factCorrectionPrompt(draft.correctionField) : text(draft.language, 'correction');
  if (draft.phase === 'approved') return approvalPrompt();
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
  if (['opening', 'thinking'].includes(mode)) {
    $('state').textContent = 'Loading speech model · ' + percent + '%';
  }
}

async function listenNow() {
  if (recorder.active || !handsFree) return;
  const message = prompt || promptForPhase();
  if (!await prepareMic() || !handsFree) return;
  interim = '';
  preview = null;
  turnId = crypto.randomUUID();
  turnStart = Date.now();
  $('record-time').value = '00:00';
  state(voicePaused ? 'paused' : 'listening', message);
  const shortAnswer = answerChoices(draft, question || nextQuestion(draft)).includes('yes');
  recorder.start(draft.phase === 'account' ? 'account' : shortAnswer ? 'yes-no' : 'standard');
}

function checkpoint(samples) {
  const id = turnId;
  const target = draft;
  if (!id || checkpointing || target.pending?.id === id && !recorder.active) return;
  checkpointing = true;
  const pending = {id, draftId: target.id, samples, language: languageForAudio(), time: turnStart};
  target.pending = {id};
  putAudio(pending).then(persist).catch(() => {}).finally(() => { checkpointing = false; });
  if (warm && !preview) {
    preview = model('transcribe', {audio: samples, language: pending.language, keywords: speechHints()}).then(result => {
      if (recorder.active && turnId === id && result.words) {
        interim = result.words;
        if (tab === 'transcript') renderTranscript();
      }
    }).catch(() => {}).finally(() => { preview = null; });
  }
}

const recorder = new Recorder({
  level: amount => {
    $('wave').style.setProperty('--level', String(Math.min(1.3, Math.max(0.2, amount * 21))));
    const seconds = Math.max(0, Math.floor((Date.now() - turnStart) / 1000));
    $('record-time').value = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  },
  checkpoint,
  stop: finishTurn,
  lost: () => {
    handsFree = false;
    cancelSpeech();
    state('paused', promptForPhase());
    warn('The microphone disconnected. Tap the microphone to choose an available input.');
  },
  silent: async () => {
    recorder.stop();
    handsFree = false;
    recorder.close();
    state('paused', promptForPhase());
    warn('No clear speech was captured. Tap the microphone to continue.');
  }
});

function promptLanguage() {
  return ['auto', 'hi-precise'].includes(prefs.language) ? 'hi' : prefs.language;
}

function languageForAudio() {
  if (draft.practice) return 'hi-precise';
  return prefs.language === 'auto' ? (['idle','account'].includes(draft.phase) ? '' : draft.language) : prefs.language;
}

function speechHints() {
  return [draft.facts.place, draft.facts.source].filter(Boolean);
}

async function prepareMic() {
  if (!isSecureContext || !navigator.mediaDevices?.getUserMedia || !globalThis.AudioContext) {
    warn('Microphone access requires a supported browser on HTTPS or localhost.');
    return false;
  }
  const request = ++micRequest;
  state('opening', 'Choose Allow in the browser to begin recording.');
  try {
    await recorder.open();
    return request === micRequest;
  } catch (error) {
    if (request !== micRequest) return false;
    state(idleMode(), promptForPhase());
    const message = error.name === 'NotAllowedError' ? 'Microphone permission is blocked for this address. Allow it in your browser site settings, then tap again.' :
      error.name === 'NotFoundError' ? 'No microphone was found. Connect an input or use an audio recording.' :
        'Could not open the microphone. Check the selected input or use an audio recording.';
    warn(message);
    return false;
  }
}

function cancelMicRequest() {
  if (mode !== 'opening') return;
  micRequest++;
  recorder.close();
  state(idleMode(), draft.phase === 'idle' ? '' : promptForPhase());
}

async function mic() {
  if (recorder.active && voicePaused) {
    recorder.stop();
    voicePaused = false;
    return listenNow();
  }
  if (recorder.active) return finishTurn();
  if (['thinking', 'generating', 'sending', 'opening', 'pending'].includes(mode)) return;
  const interrupted = ['reading', 'speaking'].includes(mode);
  voicePaused = false;
  cancelSpeech();
  warning = '';
  try { recorder.arm(); } catch {}
  handsFree = true;
  if (!warm) {
    model('warm', {language: languageForAudio()}, downloadProgress).then(() => { warm = true; }).catch(() => {});
  }
  if (draft.phase === 'idle') {
    draft.phase = 'account';
    draft.language = promptLanguage();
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
  if (!samples) {
    processed = false;
    return retryPrompt();
  }
  try {
    await processAudio({id, draftId: draft.id, samples, language: languageForAudio(), time: turnStart});
  } finally {
    processed = false;
  }
}

async function retryPrompt() {
  interim = '';
  return unclearAnswer();
}

async function processAudio(record) {
  draft.pending = {id: record.id};
  if (record.samples) await putAudio(record).catch(() => {});
  await persist();
  state('thinking', 'Transcribing on this device.');
  let result;
  try {
    if (preview) await preview;
    if (!record.samples || record.samples.length < 1500) throw new Error('No clear audio was captured.');
    result = await model('transcribe', {
      audio: record.samples, language: record.language, keywords: speechHints()
    }, downloadProgress);
    warm = true;
    $('network').textContent = result.engine === 'indic-lekhan' ? 'Hindi accuracy · on device' : 'On-device workspace';
  } catch {
    handsFree = false;
    recorder.close();
    state('pending', 'Your audio is saved on this device.');
    warn('The speech pack could not finish. Reconnect if needed and retry the saved audio.');
    return;
  }
  const previous = draft.pending;
  draft.pending = null;
  const followup = interpret(result.words, result.language);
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
  warning = '';
  await processAudio(record);
}

async function importAudio(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || mode === 'pending') return;
  cancelSpeech();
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
      draft.language = promptLanguage();
    }
    await processAudio({id: crypto.randomUUID(), draftId: draft.id, samples: audio, language: languageForAudio(), time: Date.now()});
  } catch (error) {
    state(idleMode(), promptForPhase());
    warn(error.message || 'This audio format could not be opened.');
  }
}

async function startPractice() {
  if (draft.phase !== 'idle' || mode !== 'idle') return;
  warning = '';
  handsFree = false;
  draft.practice = true;
  draft.language = 'hi';
  draft.phase = 'account';
  state('thinking', 'Opening a fictional practice recording.');
  try {
    const response = await fetch('/practice.m4a');
    if (!response.ok) throw new Error('Practice recording unavailable.');
    const samples = await fromFile(await response.blob());
    await processAudio({id: crypto.randomUUID(), draftId: draft.id, samples, language: 'hi-precise', time: Date.now()});
  } catch {
    draft = newDraft();
    state('idle', '');
    warn('Could not open the practice recording. You can record your own account.');
  }
}

async function repeatQuestion() {
  if (!prompt || !['clarifying', 'paused', 'correcting', 'reviewing'].includes(mode)) return;
  warning = '';
  await say(promptForPhase(), idleMode(), handsFree);
}

async function beginFactCorrection(key) {
  if (!draft.report || ['opening', 'thinking', 'generating', 'sending', 'listening'].includes(mode)) return;
  const resume = handsFree;
  await stopForButton();
  handsFree = resume;
  draft.phase = 'correction';
  draft.correctionField = key;
  await persist();
  return say(factCorrectionPrompt(key), 'correcting', handsFree);
}

async function pauseMic() {
  handsFree = false;
  const pendingId = turnId;
  recorder.stop();
  recorder.close();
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
  return say(approvalPrompt(), 'approved');
}

function channelName(channel) {
  return channel === 'whatsapp' ? 'WhatsApp' : 'Email';
}

async function confirm(channel) {
  if (!draft.report || !draft.approved || draft.practice) return;
  draft.phase = 'confirm';
  draft.channel = channel;
  await persist();
  return say(text(draft.language, 'confirm', channelName(channel)), 'confirming');
}

async function send() {
  if (!draft.approved || draft.phase !== 'confirm' || !draft.report || draft.practice) return;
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
  cancelSpeech();
  interim = '';
  handsFree = false;
}

async function interruptForRead() {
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
  return say(approvalPrompt(), 'approved', false);
}

async function saveFromButton() {
  await stopForButton();
  await persist();
  return say(text(draft.language, 'saved'), 'saved', false);
}

function download() {
  const content = draft.practice ? 'PRACTICE RECORDING\n\n' + reportText(draft.report) : reportText(draft.report);
  const url = URL.createObjectURL(new Blob([content], {type: 'text/plain;charset=utf-8'}));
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
  $('voice-quality').value = prefs.quality;
  $('publication').value = prefs.publication;
  $('whatsapp-number').value = prefs.whatsapp;
  $('editor-email').value = prefs.email;
  $('desk-code').value = deskCode;
  $('settings-dialog').showModal();
}

$('settings-dialog').addEventListener('close', () => {
  if ($('settings-dialog').returnValue !== 'save') return;
  const previousPublication = prefs.publication;
  prefs.quality = $('voice-quality').value;
  prefs.publication = $('publication').value;
  prefs.whatsapp = $('whatsapp-number').value.trim();
  prefs.email = $('editor-email').value.trim();
  deskCode = $('desk-code').value;
  for (const key of ['quality', 'publication', 'whatsapp', 'email']) savePref('field-' + key, prefs[key]);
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
$('speech-output').addEventListener('ended', event => {
  if (event.target.dataset.replay !== 'true') return;
  delete event.target.dataset.replay;
  event.target.hidden = true;
  warning = '';
  render();
  if (handsFree) listenNow();
});
$('stop').addEventListener('click', finishTurn);
$('pause').addEventListener('click', pauseMic);
$('repeat').addEventListener('click', repeatQuestion);
$('practice').addEventListener('click', startPractice);
$('retry').addEventListener('click', retryAudio);
$('cancel-mic').addEventListener('click', cancelMicRequest);
$('new-report').addEventListener('click', startOver);
$('settings').addEventListener('click', settings);
$('nav-report').addEventListener('click', () => view(false));
$('nav-drafts').addEventListener('click', () => view(true));
$('tab-transcript').addEventListener('click', () => selectedTab('transcript'));
$('tab-report').addEventListener('click', () => selectedTab('report'));
$('tab-facts').addEventListener('click', () => selectedTab('facts'));
$('audio-file').addEventListener('change', importAudio);
$('language').value = prefs.language;
$('language').addEventListener('change', event => {
  prefs.language = event.target.value;
  savePref('field-language', prefs.language);
  if (['idle', 'account'].includes(draft.phase)) draft.language = promptLanguage();
  warm = false;
  if (mode === 'idle') warn('');
});
globalThis.addEventListener('online', () => {
  network();
  if (mode === 'pending' && draft.pending) retryAudio();
});
globalThis.addEventListener('offline', network);
globalThis.addEventListener('pagehide', () => {
  recorder.close();
  cancelSpeech();
});
fetch('/api/desk').then(response => response.json()).then(value => { desk = value; }).catch(() => {});
navigator.serviceWorker?.register('/sw.js').catch(() => {});
network();
refreshDrafts();
render();
