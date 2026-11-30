import test from 'node:test';
import assert from 'node:assert/strict';
import {answerIntent, buildReport, correctField, evidenceRows, extract, newDraft, nextQuestion, recordAnswer} from '../public/interview.js';

const mixed = 'रामपुर गाँव में आज सुबह आठ बजे bridge टूट गया। दो बच्चे घायल हुए। सरपंच ने कहा कि तीन साल से मरम्मत की मांग की गई थी।';

test('mixed Hindi account preserves place, time, incident, and consequences', () => {
  const facts = extract(mixed);
  assert.equal(facts.place, 'रामपुर');
  assert.match(facts.event, /bridge टूट गया/u);
  assert.match(facts.time, /आठ बजे/u);
  assert.equal(facts.impact, 'दो बच्चे घायल हुए');
  assert.equal(facts.source, 'सरपंच');
});

test('Hindi answers confirm or skip one question at a time', () => {
  const draft = newDraft();
  draft.facts = extract(mixed);
  const place = nextQuestion(draft);
  assert.equal(place.key, 'checkPlace');
  assert.equal(recordAnswer(draft, place, 'हाँ जी, मैंने खुद देखा था।'), true);
  assert.equal(nextQuestion(draft).key, 'witness');
  assert.equal(recordAnswer(draft, nextQuestion(draft), 'मुझे नहीं पता।'), true);
  assert.notEqual(nextQuestion(draft).key, 'witness');
  assert.equal(answerIntent('Mainne apni aankhon se dekha tha.'), 'yes');
});

test('natural Hindi and Hinglish eyewitness answers advance to the right question', () => {
  const toWitness = () => {
    const draft = newDraft();
    draft.facts = extract('रामपुर गाँव में आज सुबह आठ बजे पुल टूट गया। दो बच्चे घायल हुए।');
    assert.equal(recordAnswer(draft, nextQuestion(draft), 'हाँ'), true);
    assert.equal(nextQuestion(draft).key, 'witness');
    return draft;
  };

  for (const answer of ['हाँ, मैंने यह घटना अपनी आँखों से देखी थी।', 'मैंने घटना ख़ुद देखी थी।', 'हां जी', 'Haan maine ghatna khud dekhi thi']) {
    const draft = toWitness();
    assert.equal(recordAnswer(draft, nextQuestion(draft), answer), true, answer);
    assert.equal(draft.facts.witness, true, answer);
    assert.equal(nextQuestion(draft).key, 'checkImpact', answer);
  }

  for (const answer of ['जी नहीं।', 'जी नहीं, मैंने घटना नहीं देखी थी।', 'मैंने यह घटना देखी नहीं थी।', 'Nahi maine ghatna khud nahi dekhi thi']) {
    const draft = toWitness();
    assert.equal(recordAnswer(draft, nextQuestion(draft), answer), true, answer);
    assert.equal(draft.facts.witness, false, answer);
    assert.equal(nextQuestion(draft).key, 'source', answer);
  }

  const draft = toWitness();
  for (const answer of ['क्या आपने घटना खुद देखी?', 'हाँ, मैंने सुना था', 'रामपुर में']) {
    assert.equal(recordAnswer(draft, nextQuestion(draft), answer), false, answer);
    assert.equal(nextQuestion(draft).key, 'witness', answer);
  }
  assert.equal(recordAnswer(draft, nextQuestion(draft), 'अगला सवाल'), true);
  assert.equal(draft.facts.witness, undefined);
  assert.equal(nextQuestion(draft).key, 'source');
});

test('rejected details remain unavailable and do not repeat after skip', () => {
  const draft = newDraft();
  draft.facts = extract(mixed);
  const place = nextQuestion(draft);
  assert.equal(recordAnswer(draft, place, 'आठ बजे'), false);
  assert.equal(recordAnswer(draft, place, 'अगला सवाल'), true);
  assert.equal(draft.facts.place, undefined);
  assert.equal(evidenceRows(draft).find(item => item.key === 'place').skipped, true);
  assert.notEqual(nextQuestion(draft).key, 'place');
});

test('a targeted fact correction invalidates approval and updates headline and body', () => {
  const draft = newDraft();
  draft.facts = {...extract(mixed), witness: true, impactWitness: true, direct: false, quote: 'unconfirmed words'};
  draft.approved = true;
  draft.receipt = 'prior';
  assert.equal(correctField(draft, 'impact', 'तीन बच्चे घायल हुए।'), true);
  const report = buildReport(draft);
  assert.match(report.headline, /तीन बच्चे/u);
  assert.match(report.body.join(' '), /तीन बच्चे/u);
  assert.equal(report.quotation, '');
  assert.equal(draft.approved, false);
  assert.equal(draft.receipt, '');
});

test('changing a source reopens the source check and removes the old quotation', () => {
  const draft = newDraft();
  draft.facts = {...extract(mixed), direct: true, quote: 'पुरानी बात'};
  draft.asked = ['direct', 'quote'];
  assert.equal(correctField(draft, 'source', 'पुलिस अधिकारी'), true);
  assert.equal(draft.facts.direct, false);
  assert.equal(draft.facts.quote, undefined);
  assert.ok(!draft.asked.includes('direct'));
});

test('an approximate time is followed by a question that refers to the reported time', () => {
  const draft = newDraft();
  draft.facts = extract('रामपुर गाँव में आज सुबह पुल टूट गया।');
  draft.verified.place = true;
  const question = nextQuestion(draft);
  assert.equal(question.key, 'time');
  assert.match(question.prompt, /आज सुबह/u);
});
