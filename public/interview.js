const copy = {
  en: {
    intro: 'Namaste. What did you see? Tell me in your own words.',
    event: 'What happened?',
    place: 'Where exactly did it happen?',
    time: 'When did it happen?',
    timeHint: 'You said “{value}”. About what time did it happen?',
    impact: 'Was anyone injured or otherwise affected?',
    witness: 'Did you see the incident yourself?',
    impactWitness: 'Did you see the consequences yourself?',
    impactSource: 'Who told you about the consequences?',
    source: 'Who gave you this information?',
    direct: 'Did {value} speak to you directly?',
    quote: 'What did {value} say in their exact words?',
    check: 'I heard “{value}”. Is that correct? If needed, say the correct detail.',
    ready: 'Your report is ready. I’ll read it back.',
    verify: 'Say correct to approve, or tell me what to change.',
    correction: 'Tell me the corrected detail, such as the place, time or number affected.',
    approved: 'Report approved. Say save, read again, send by email, or send on WhatsApp.',
    confirm: 'Should I share the report using {value}? Say yes or cancel.',
    saved: 'Draft saved on this device.',
    retry: 'I could not hear that clearly. Please repeat the last part.',
    yesNo: 'Please say yes, no, or skip.',
    resume: 'Say continue or tap Resume when you are ready.',
    attributed: 'According to {value},',
    account: 'The reporter said',
    witnessed: 'The eyewitness reported',
    unverified: 'The account mentions the following unverified detail',
    said: '{value} said',
    local: 'Local news',
    infra: 'Infrastructure',
    safety: 'Public safety',
    weather: 'Weather',
    civic: 'Civic services',
    unknown: 'Location unconfirmed'
  },
  hi: {
    intro: 'नमस्ते। आपने क्या देखा? अपनी भाषा में बताइए।',
    event: 'क्या हुआ था?',
    place: 'यह घटना ठीक कहाँ हुई?',
    time: 'घटना कब हुई थी?',
    timeHint: 'आपने “{value}” कहा। घटना लगभग कितने बजे हुई?',
    impact: 'क्या कोई घायल हुआ या किसी पर असर पड़ा?',
    witness: 'क्या आपने घटना खुद देखी?',
    impactWitness: 'क्या आपने इसका असर खुद देखा?',
    impactSource: 'आपको इसके असर की जानकारी किसने दी?',
    source: 'आपको यह जानकारी किसने दी?',
    direct: 'क्या {value} ने आपसे खुद बात की?',
    quote: '{value} ने क्या कहा? उनके असली शब्द बताइए।',
    check: 'मैंने “{value}” सुना। क्या यह सही है? ज़रूरत हो तो सही बात बताइए।',
    ready: 'खबर तैयार है। मैं इसे पढ़कर सुनाता हूँ।',
    verify: 'सही है कहकर मंज़ूर करें या बताएं क्या बदलना है।',
    correction: 'सही जानकारी बताइए, जैसे जगह, समय या प्रभावित लोगों की संख्या।',
    approved: 'खबर मंज़ूर है। बोलें सेव करो, दोबारा सुनाओ, ईमेल करो, या व्हाट्सऐप पर भेजो।',
    confirm: 'क्या खबर {value} से भेज दूँ? हाँ या रद्द बोलिए।',
    saved: 'खबर इस डिवाइस पर सेव है।',
    retry: 'आवाज़ साफ़ सुनाई नहीं दी। आखिरी बात फिर से बोलिए।',
    yesNo: 'कृपया हाँ, नहीं, या अगला सवाल बोलिए।',
    resume: 'जारी रखो बोलें या फिर से शुरू करें।',
    attributed: '{value} के अनुसार,',
    account: 'रिपोर्टर के मुताबिक',
    witnessed: 'प्रत्यक्षदर्शी रिपोर्टर के मुताबिक',
    unverified: 'इस जानकारी की पुष्टि नहीं हुई है',
    said: '{value} ने कहा',
    local: 'स्थानीय खबर',
    infra: 'बुनियादी ढाँचा',
    safety: 'जन सुरक्षा',
    weather: 'मौसम',
    civic: 'नागरिक सेवाएँ',
    unknown: 'स्थान अपुष्ट'
  },
  mr: {
    intro: 'नमस्कार. तुम्ही काय पाहिलं? तुमच्या भाषेत सांगा.',
    event: 'काय घडलं?',
    place: 'ही घटना नेमकी कुठे घडली?',
    time: 'घटना कधी घडली?',
    timeHint: 'तुम्ही “{value}” म्हटलं. घटना साधारण किती वाजता घडली?',
    impact: 'कोणी जखमी झालं किंवा कोणावर परिणाम झाला का?',
    witness: 'तुम्ही घटना स्वतः पाहिली का?',
    impactWitness: 'तुम्ही घटनेचा परिणाम स्वतः पाहिला का?',
    impactSource: 'या परिणामाची माहिती तुम्हाला कोणी दिली?',
    source: 'तुम्हाला ही माहिती कोणी दिली?',
    direct: '{value} तुमच्याशी थेट बोलले का?',
    quote: '{value} नेमकं काय म्हणाले? त्यांचे शब्द सांगा.',
    check: 'मी “{value}” असं ऐकलं. हे बरोबर आहे का? योग्य माहिती सांगा.',
    ready: 'बातमी तयार आहे. मी वाचून दाखवतो.',
    verify: 'मान्य असल्यास बरोबर म्हणा किंवा काय बदलायचं ते सांगा.',
    correction: 'योग्य ठिकाण, वेळ किंवा परिणाम सांगा.',
    approved: 'बातमी मंजूर झाली. जतन करा, पुन्हा वाचा, ईमेल करा किंवा व्हॉट्सॲपवर पाठवा असं म्हणा.',
    confirm: 'बातमी {value} ने पाठवू का? हो किंवा रद्द म्हणा.',
    saved: 'मसुदा या डिव्हाइसवर जतन केला.',
    retry: 'आवाज स्पष्ट ऐकू आला नाही. शेवटचं वाक्य पुन्हा सांगा.',
    yesNo: 'कृपया हो, नाही किंवा पुढचा प्रश्न म्हणा.',
    resume: 'तयार झाल्यावर पुढे चालू करा.',
    attributed: '{value} यांच्या माहितीनुसार,',
    account: 'वार्ताहराच्या माहितीनुसार',
    witnessed: 'प्रत्यक्षदर्शी वार्ताहराच्या माहितीनुसार',
    unverified: 'या तपशिलाची पुष्टी झालेली नाही',
    said: '{value} म्हणाले',
    local: 'स्थानिक बातमी',
    infra: 'पायाभूत सुविधा',
    safety: 'सार्वजनिक सुरक्षा',
    weather: 'हवामान',
    civic: 'नागरी सेवा',
    unknown: 'ठिकाण अपुष्ट'
  },
  or: {
    intro: 'ନମସ୍କାର। ଆପଣ କ’ଣ ଦେଖିଲେ? ନିଜ ଭାଷାରେ କୁହନ୍ତୁ।',
    event: 'କ’ଣ ଘଟିଲା?',
    place: 'ଘଟଣାଟି ଠିକ୍ କେଉଁଠାରେ ଘଟିଲା?',
    time: 'ଘଟଣାଟି କେବେ ଘଟିଲା?',
    timeHint: 'ଆପଣ “{value}” କହିଲେ। ଘଟଣାଟି ପ୍ରାୟ କେତେବେଳେ ଘଟିଲା?',
    impact: 'କେହି ଆହତ କିମ୍ବା ପ୍ରଭାବିତ ହୋଇଛନ୍ତି କି?',
    witness: 'ଆପଣ ଘଟଣାଟି ନିଜେ ଦେଖିଲେ କି?',
    impactWitness: 'ଆପଣ ଏହାର ପ୍ରଭାବ ନିଜେ ଦେଖିଲେ କି?',
    impactSource: 'ଏହାର ପ୍ରଭାବ ବିଷୟରେ ଆପଣଙ୍କୁ କିଏ କହିଲେ?',
    source: 'ଆପଣଙ୍କୁ ଏହି ସୂଚନା କିଏ ଦେଲେ?',
    direct: '{value} ଆପଣଙ୍କ ସହିତ ସିଧାସଳଖ କଥା ହୋଇଥିଲେ କି?',
    quote: '{value} କ’ଣ କହିଥିଲେ? ଠିକ୍ ଶବ୍ଦଗୁଡ଼ିକ କୁହନ୍ତୁ।',
    check: 'ମୁଁ “{value}” ଶୁଣିଲି। ଏହା ଠିକ୍ କି? ସଠିକ୍ କଥା କୁହନ୍ତୁ।',
    ready: 'ଖବର ପ୍ରସ୍ତୁତ। ମୁଁ ପଢ଼ି ଶୁଣାଉଛି।',
    verify: 'ଠିକ୍ ଅଛି କୁହନ୍ତୁ କିମ୍ବା କ’ଣ ବଦଳିବ କୁହନ୍ତୁ।',
    correction: 'ସଠିକ୍ ସ୍ଥାନ, ସମୟ କିମ୍ବା ପ୍ରଭାବ ବିଷୟରେ କୁହନ୍ତୁ।',
    approved: 'ଖବର ଅନୁମୋଦିତ। ସେଭ୍ କରନ୍ତୁ, ପୁଣି ପଢ଼ନ୍ତୁ, ଇମେଲ୍ କିମ୍ବା ହ୍ୱାଟସଆପରେ ପଠାନ୍ତୁ ବୋଲି କୁହନ୍ତୁ।',
    confirm: 'ଖବରଟି {value} ଦ୍ୱାରା ପଠାଇବି କି? ହଁ କିମ୍ବା ନା କୁହନ୍ତୁ।',
    saved: 'ଡ୍ରାଫ୍ଟ ଏହି ଡିଭାଇସରେ ସେଭ୍ ହୋଇଛି।',
    retry: 'କଥା ସ୍ପଷ୍ଟ ଶୁଣାଗଲା ନାହିଁ। ଶେଷ କଥା ପୁଣି କୁହନ୍ତୁ।',
    yesNo: 'ଦୟାକରି ହଁ, ନା କିମ୍ବା ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ କୁହନ୍ତୁ।',
    resume: 'ପ୍ରସ୍ତୁତ ହେଲେ ପୁଣି ଆରମ୍ଭ କରନ୍ତୁ।',
    attributed: '{value}ଙ୍କ ଅନୁସାରେ,',
    account: 'ରିପୋର୍ଟରଙ୍କ ଅନୁସାରେ',
    witnessed: 'ପ୍ରତ୍ୟକ୍ଷଦର୍ଶୀଙ୍କ ଅନୁସାରେ',
    unverified: 'ଏହି ସୂଚନାର ପୁଷ୍ଟି ହୋଇନାହିଁ',
    said: '{value} କହିଛନ୍ତି',
    local: 'ସ୍ଥାନୀୟ ଖବର',
    infra: 'ଭିତ୍ତିଭୂମି',
    safety: 'ଜନ ସୁରକ୍ଷା',
    weather: 'ପାଣିପାଗ',
    civic: 'ନାଗରିକ ସେବା',
    unknown: 'ସ୍ଥାନର ପୁଷ୍ଟି ହୋଇନାହିଁ'
  }
};

export const locales = {en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', or: 'or-IN'};
export const text = (lang, key, value = '') => (copy[lang] || copy.en)[key]?.replace('{value}', () => value) || '';

const commands = {
  yes: /^(?:yes(?: please| send it)?|yeah|correct|right|confirmed|approve|haan?(?: bhej do)?|han|sahi(?: hai)?|bilkul|हाँ(?: भेज दो)?|हां(?: भेज दो)?|हा[ँं]|सही(?: है)?|बिल्कुल|ठीक(?: है)?|हो(?:य)?|बरोबर(?: आहे)?|ହଁ|ଠିକ୍(?: ଅଛି)?)$/iu,
  no: /^(?:no|cancel|no thanks|nahi[n]?|नहीं|नही|ना|नको|नाही|रद्द(?: करो)?|ନା|ନାହିଁ|ବାତିଲ)$/iu,
  skip: /^(?:skip|next(?: question)?|(?:i )?don.t know|unknown|pata nah[iy]+[n]?|agla sawaal|पता नहीं|अगला सवाल|माहित नाही|पुढचा प्रश्न|ଜାଣିନି|ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ)$/iu,
  pause: /^(?:wait|pause|ruko|रुको|रुकिए|थांबा|ଅପେକ୍ଷା କରନ୍ତୁ)$/iu,
  resume: /^(?:resume|continue|jaari rakho|जारी रखो|आगे बढ़ो|चालू करा|ପୁଣି ଆରମ୍ଭ କରନ୍ତୁ)$/iu,
  done: /^(?:done|finished|ho gaya|हो गया|झालं|झाले|ସରିଲା)$/iu,
  read: /(?:read(?: it)? again|read back|dobara sunao|फिर से सुनाओ|दोबारा सुनाओ|पुन्हा (?:वाचा|सांगा)|ପୁଣି ପଢ଼ନ୍ତୁ)/iu,
  save: /^(?:save(?: it| report)?|save karo|सेव करो|सहेज लो|जतन करा|ସେଭ୍ କରନ୍ତୁ)$/iu,
  change: /^(?:change(?: it)?|correct it|badlo|बदलो|बदलें|बदला|ବଦଳାନ୍ତୁ)$/iu,
  whatsapp: /(?:whats\s*app|व्हाट्स[ऐएॲ]प|वॉट्सऐप|ହ୍ୱାଟସଆପ)/iu,
  email: /(?:e-?mail|ईमेल|ई-मेल|इमेल|ଇମେଲ୍)/iu,
  send: /^(?:send(?: it| report)?|bhej do|भेज दो|पाठवा|ପଠାନ୍ତୁ)$/iu
};

const impacts = /(?:injur|hurt|killed|affected|hospital|wound|dead|ghaa?yal|ghayel|zakhmi|bachche|घायल|ज़ख्मी|जख्मी|जखमी|मौत|मृत|प्रभावित|आहत|आहात|बाधित|आहत|आहेत|ଦେହାନ୍ତ|ଆହତ|ମୃତ|ପ୍ରଭାବିତ)/iu;
const events = /(?:collapse|broke|broken|flood|caught fire|accident|fell|closed|blocked|damaged|opened|protest|broke down|toot|tut(?:a| gaya)?|gir gaya|dhah gaya|(?:dood|tood|tut|thood)\s+(?:gaya|gayi)|टूट|गिर|गया|गई|लगी|बाढ़|ठप्प|बंद|कोसळ|घडल|लागल|पुर|अपघात|ଭାଙ୍ଗି|ବନ୍ୟା|ଦୁର୍ଘଟଣା|ନିଆଁ|ବନ୍ଦ)/iu;
const locations = [
  /(?:\b(?:in|at|near)\s+)([\p{L}\p{M}][\p{L}\p{M} -]{1,52}?)(?=\s+(?:at|today|yesterday|this|around|near|on|and|was|the|a)\b|[,.!?;।]|$)/iu,
  /([\p{L}\p{M}][\p{L}\p{M}-]{1,35})\s+(?:(?:gaon|gaaon|gaav|gaw?n|gaa?nv)(?:\s+(?:mein|me|mai))?|village|गांव(?:\s+में)?|गाँव(?:\s+में)?|गाव(?:ात|ामध्ये)?|ଗାଁ(?:ରେ)?)(?=\s|$|[,.।])/iu
];
const clocks = [
  /(?:around\s+|about\s+|at\s+)?(?:\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)|\d{1,2}:\d{2}|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:o.clock|a\.?m\.?|p\.?m\.?))/iu,
  /(?:(?:आज\s+सुबह|सुबह|शाम|रात|आज|दोपहर|आज सकाळी|सकाळी|संध्याकाळी|aaj subah|subah|shaam|raat|आजि|ଆଜି ସକାଳେ|ସକାଳେ|ସନ୍ଧ୍ୟାରେ)\s+)?(?:करीब|लगभग|सुमारे|lagbhag|karib|ପ୍ରାୟ)?\s*(?:[\d०-९୦-୯]{1,2}(?::[\d०-९୦-୯]{2})?|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस|ग्यारह|बारह|दोन|सहा|नऊ|दहा|ek|do|teen|tin|char|chaar|paanch|panch|chhe|aath|saat|nau|das|आठ|ଆଠ)\s*(?:बजे|वाजता|baje|ଟା)/iu,
  /\b(?:today|yesterday|last night|this morning|this afternoon)\b|आज(?:\s+(?:सुबह|शाम|सकाळी))?|कल(?:\s+(?:सुबह|शाम))?|काल|ଆଜି(?: ସକାଳେ)?|ଗତକାଲି|\baaj(?: subah| shaam)?\b/iu
];
const sources = /\b(?:sarpan(?:ch|th)|village head|police officer|police|teacher|doctor|resident|witness|ward member|fire officer)\b|सरपंच|ग्राम प्रधान|प्रधान|पुलिस|पोलीस|शिक्षक|डॉक्टर|ପୋଲିସ|ସରପଞ୍ଚ|ଶିକ୍ଷକ/iu;
const sourceSpeech = /(?:told|said|according to|bol raha|keh raha|ne kaha|bataya|कहा|बताया|बोल रहा|म्हणाले|सांगितले|କହିଲେ|କହିଛନ୍ତି)/iu;

export function command(value) {
  const clean = spokenWords(value);
  return Object.entries(commands).find(([, pattern]) => pattern.test(clean))?.[0] || '';
}

function spokenWords(value) {
  return value.normalize('NFC').trim().toLowerCase().replace(/[.!?।,،…]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function answerIntent(value) {
  const exact = command(value);
  if (exact) return exact;
  const words = spokenWords(value);
  if (/^(?:(?:mujhe |mereko |humko )?(?:nahi?n?|nahin) (?:maloom|maalum|pata)|(?:mujhe |mereko )?(?:pata|maloom|maalum) nah[iy]n?|(?:मुझे |हमको )?(?:नहीं पता|पता नहीं|मालूम नहीं|नहीं मालूम)|(?:pata nahi|next question|agla (?:sawaal|sawal)) (?:ji|sir|please|kar do)|agla (?:sawaal|sawal)(?: poochho| puchho)?|अगला सवाल (?:पूछो|पूछिए))$/iu.test(words)) return 'skip';
  const positive = /^(?:yes(?: i did| i saw it| i saw it myself| they did| that.s right)?|yeah i did|(?:haan?|han|ha)(?:ji| ji)?(?: (?:bilkul|sahi hai|mainn?e (?:khud )?(?:dekha|dekha tha|suna)(?: hai)?|mainn?e dekha tha|unhone (?:mujhse )?baat ki))?|(?:हाँ|हां|हा)(?:जी| जी)?(?: (?:बिल्कुल|सही है|मैंने (?:खुद |स्वयं )?(?:देखा|देखा था|सुना)(?: है)?|उन्होंने (?:मुझसे )?बात की))?|(?:जी )?(?:बिल्कुल|सही है|हाँ)|जी हां|बिलकुल सही|हो मी पाहिलं|होय मी पाहिलं|ହଁ ମୁଁ ଦେଖିଲି)$/iu;
  const negative = /^(?:no(?: i (?:did not|didn.t)(?: see (?:it|that))?| they (?:did not|didn.t))?|(?:nahi?n?|nahin)(?:ji| ji)?(?: (?:mainn?e )?(?:khud )?(?:nahi[n]? )?(?:dekha|suna)(?: tha)?)?|mainn?e (?:khud )?(?:nahi[n]? dekha|dekha nahi[n]?)|(?:नहीं|नही)(?:जी| जी)?(?: मैंने (?:खुद )?(?:नहीं )?(?:देखा|सुना)(?: था)?)?|मैंने (?:खुद )?(?:नहीं देखा|देखा नहीं)|नाही मी पाहिलं नाही|ନା ମୁଁ ଦେଖିନି)$/iu;
  if (positive.test(words) || /^(?:mainn?e (?:(?:khud|apni aankhon se) )?(?:dekha|suna)(?: tha| hai)?|मैंने (?:खुद |अपनी आँखों से )?(?:देखा|सुना)(?: था| है)?|i (?:saw|heard) (?:it|that)(?: myself)?)$/iu.test(words)) return 'yes';
  if (negative.test(words)) return 'no';
  return '';
}

export function answerChoices(draft, question) {
  if (draft.phase !== 'interview' || !question) return [];
  return ['witness', 'impactWitness', 'direct', 'checkPlace', 'checkImpact'].includes(question.key) ? ['yes', 'no', 'skip'] : ['skip'];
}

const noSight = 'नहीं|नही|न|nah[iy]n?|did not|didn.t|not';
const firsthand = 'खुद(?: ही)?|स्वयं|अपनी आ[ँं]खों से|khud|apni aankhon se';
const sightClause = new RegExp([
  '^(?:(?<reply>हाँ|हां|हा|yes|haan?|han|नहीं|नही|ना|nah[iy]n?|no)(?: जी| ji)? )?',
  '(?:(?:मैंने|हमने|मैं ने|हम ने|mainn?e|humne|i) )?',
  `(?:(?:${firsthand}) )?`,
  '(?:(?:(?:(?:यह|ये|इस|वह|वो) )?घटना(?: को)?|इसका असर|ये|वो|ghatna(?: ko)?|it|that) )?',
  `(?:(?:${firsthand}) )?(?:(?<before>${noSight}) )?`,
  '(?:देख[ाीे]|dekha|dekhi|saw|see)',
  `(?: (?<after>${noSight}))?(?: (?:था|थी|है|tha|thi|hai|myself|it|that))*$`
].join(''), 'iu');

function eyewitnessIntent(value) {
  const words = spokenWords(value).replace(/़/gu, '').replace(/^(?:जी|ji) /iu, '');
  if (/^(?:हाँ जी|हां जी|haan? ji|han ji)$/iu.test(words)) return 'yes';
  const match = sightClause.exec(words)?.groups;
  if (match) return match.before || match.after || command(match.reply || '') === 'no' ? 'no' : 'yes';
  const intent = answerIntent(words);
  return intent === 'yes' && /(?:सुना|suna|heard)/iu.test(words) ? '' : intent;
}

export function languageOf(value, hint = '', fallback = 'hi') {
  const matching = {hindi: 'hi', marathi: 'mr', english: 'en', odia: 'or', oriya: 'or', en: 'en', hi: 'hi', mr: 'mr', or: 'or'};
  if (/[\u0b00-\u0b7f]/u.test(value)) return 'or';
  if (/(?:गावात|झाल[ेीा]ं?|कोसळला|म्हणाले|सकाळी|दोन|आहे)/u.test(value) || matching[hint] === 'mr') return 'mr';
  if (/[\u0900-\u097f]/u.test(value) || /\b(?:gaon|mein|subah|toot|ghayal|hua|bachche)\b/iu.test(value)) return 'hi';
  return matching[hint] || (/[a-z]{3}/iu.test(value) ? 'en' : fallback);
}

const trim = value => value.trim().replace(/^[\s,;:]+|[\s.!?।,;:]+$/gu, '');
const fold = value => trim(value).toLowerCase().replace(/\s+/g, ' ');
const split = value => value.split(/[,;।!?]+|\.(?=\s+[A-Z]|$)/u).map(trim).filter(Boolean);
const firstMatch = (value, patterns) => patterns.map(pattern => value.match(pattern)).find(Boolean);

export function extract(account) {
  const clean = account.replace(/^(?:(?:um+|uh+|erm|well|मतलब|अं|umm|म्हणजे)\s*[,।]?\s+)+/iu, '').replace(/\b(\w+)(?:\s+\1\b)+/giu, '$1');
  const separated = clean.replace(/\s+(?:मैंने (?:खुद )?देखा कि|(?:हादसे|घटना|दुर्घटना) में(?=\s+.{0,46}(?:घायल|जख्मी|मृत))|i saw that|mainn?e (?:khud )?dekha ki)\s+/giu, ', ').replace(/\s+(?=(?:sarpan(?:ch|th)\s+ne\b|सरपंच\s+ने|police\s+(?:said|told)\b))/giu, ', ');
  const clauses = split(separated).flatMap(part => part.split(/\s+(?:and|और|आणि|ଏବଂ)\s+(?=.{0,55}(?:injur|hurt|घायल|जखमी|ଆହତ))/iu));
  const event = clauses.find(part => events.test(part) && !(sources.test(part) && sourceSpeech.test(part)));
  const impact = clauses.find(part => impacts.test(part) && part !== event);
  const sourcePart = clauses.find(part => sources.test(part) && sourceSpeech.test(part));
  const place = firstMatch(clean, locations)?.[1];
  const time = firstMatch(clean, clocks)?.[0];
  const source = sourcePart?.match(sources)?.[0];
  const quote = sourcePart?.match(/[“"「]([^”"」]+)[”"」]/u)?.[1];
  const fields = {event, place, time, impact, source, quote};
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value?.trim()).map(([key, value]) => [key, trim(value)]));
}

export function newDraft() {
  return {
    id: globalThis.crypto.randomUUID(), created: new Date().toISOString(), language: 'hi', phase: 'idle',
    account: '', dialogue: [], facts: {}, asked: [], verified: {}, report: null, approved: false,
    receipt: '', pending: null, channel: '', correctionField: '', practice: false
  };
}

export function nextQuestion(draft) {
  const {facts, asked, verified} = draft;
  const has = key => Boolean(facts[key]);
  const questions = [
    ['event', !has('event')], ['place', !has('place')], ['checkPlace', has('place') && !verified.place, 'place'],
    ['time', !has('time') || !firstMatch(facts.time, clocks.slice(0, 2))],
    ['witness', true], ['source', !facts.witness && !has('source')], ['impact', !has('impact')],
    ['checkImpact', has('impact') && !verified.impact, 'impact'], ['impactWitness', has('impact')],
    ['impactSource', has('impact') && !facts.impactWitness], ['direct', has('source'), 'source'],
    ['quote', facts.direct && !has('quote'), 'source']
  ];
  for (const [key, needed, field] of questions) {
    if (!needed || asked.includes(key)) continue;
    const wording = key.startsWith('check') ? 'check' : key === 'time' && facts.time ? 'timeHint' : key;
    const referenced = field ? facts[field] : facts[key];
    return {key, field, prompt: text(draft.language, wording, referenced)};
  }
  return null;
}

export function recordAnswer(draft, question, value) {
  const {key, field} = question;
  const intent = ['witness', 'impactWitness'].includes(key) ? eyewitnessIntent(value) : answerIntent(value);
  const binary = ['witness', 'impactWitness', 'direct'].includes(key);
  const check = key.startsWith('check');
  if (binary && !['yes', 'no', 'skip'].includes(intent)) return false;
  if (check) {
    if (!['yes', 'no', 'skip'].includes(intent)) {
      const detail = trim(value.replace(/^(?:no|nah[iy]n?|नहीं|नही|नाही)\s*[,،:–-]\s*/iu, ''));
      const evidence = extract(detail);
      if (field === 'place' && !evidence.place && (evidence.time || evidence.impact || evidence.event || detail.split(/\s+/u).length > 7)) return false;
      if (field === 'impact' && !impacts.test(detail)) return false;
      if (!detail) return false;
      draft.facts[field] = evidence[field] || detail;
    }
    if (['no', 'skip'].includes(intent)) delete draft.facts[field];
    if (draft.facts[field]) draft.verified[field] = true;
    if (intent === 'skip' && !draft.asked.includes(field)) draft.asked.push(field);
    if (intent === 'no') draft.asked = draft.asked.filter(item => item !== field);
  } else if (binary) {
    if (intent === 'skip') delete draft.facts[key];
    else draft.facts[key] = intent === 'yes';
  } else if (!['skip', 'no', 'yes'].includes(intent)) {
    draft.facts[key] = trim(value);
    if (['place', 'impact'].includes(key)) draft.verified[key] = true;
  } else if (intent === 'yes') {
    return false;
  }
  draft.asked.push(key);
  if (draft.facts.source && key === 'source') draft.verified.source = true;
  return true;
}

const numberWords = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ek|do|teen|tin|char|chaar|paanch|panch|chhe|saat|aath|nau|das|एक|दो|दोन|तीन|चार|पाँच|पाच|छह|सहा|सात|आठ|नौ|नऊ|दस|दहा|ଏକ|ଦୁଇ|ତିନି|ଚାରି|ପାଞ୍ଚ';
const number = '(?:[0-9०-९୦-୯]+|(?:' + numberWords + ')(?![\\p{L}\\p{M}]))';
const replacement = new RegExp('(?:not|नहीं|नही|नव्हे|नाही|नव्हत(?:े|ं)|nahi|instead(?: of)?|rather than|ନୁହେଁ)\\s*[,،]?\\s*(' + number + ')|(' + number + ')\\s*(?:instead of|rather than)', 'iu');

export const evidenceFields = ['event', 'place', 'time', 'impact', 'source', 'quote'];

export function evidenceRows(draft) {
  return evidenceFields.map(key => {
    const value = draft.facts[key] || '';
    const confirmed = Boolean(value && (draft.verified?.[key] ||
      (key === 'event' && draft.facts.witness) ||
      (key === 'impact' && (draft.facts.impactWitness || draft.facts.impactSource)) ||
      (['source', 'quote'].includes(key) && draft.facts.direct)));
    return {key, value, confirmed, skipped: !value && draft.asked.includes(key)};
  });
}

export function correctField(draft, field, words) {
  if (!evidenceFields.includes(field)) return false;
  const value = trim(words);
  if (!value || answerIntent(value)) return false;
  const spans = extract(value);
  const replacement = spans[field] || value;
  if (replacement.length > 500) return false;
  if (field === 'place' && !spans.place && (spans.event || spans.time || spans.impact || value.split(/\s+/u).length > 8)) return false;
  const previous = draft.facts[field];
  if (previous && ['place','time','impact'].includes(field) && draft.facts.event) {
    draft.facts.event = draft.facts.event.replace(new RegExp(escapePattern(previous), 'giu'), () => replacement);
  }
  if (field === 'source' && fold(previous || '') !== fold(replacement)) {
    draft.facts.direct = false;
    delete draft.facts.quote;
    draft.asked = draft.asked.filter(key => !['direct', 'quote'].includes(key));
  }
  draft.facts[field] = replacement;
  draft.verified[field] = true;
  draft.correctionField = '';
  draft.approved = false;
  draft.receipt = '';
  return true;
}

export function correct(draft, value) {
  const clean = trim(value);
  const candidate = extract(clean);
  const previous = {...draft.facts};
  const change = clean.match(replacement);
  const explicitImpact = /^(?:impact|injuries|casualties|घायलों की संख्या|जखमी|ଆହତ)\s*[:–-]/iu.test(clean);
  const explicitPlace = /(?:^(?:place|location|village|जगह|स्थान|ठिकाण|ସ୍ଥାନ)\s*(?:is|है|आहे|[:–-])\s*|^(?:it happened (?:in|at)|घटना हुई)\s+)/iu;
  const explicitTime = /^(?:the\s+)?(?:time|समय|वेळ|ସମୟ)\s*(?:is|है|आहे|[:–-])\s*/iu;
  let field = '';
  if (candidate.place || explicitPlace.test(clean)) {
    field = 'place';
    draft.facts.place = candidate.place || trim(clean.replace(explicitPlace, ''));
  } else if (candidate.impact || explicitImpact || (previous.impact && (impacts.test(clean) || change))) {
    field = 'impact';
    if (change && previous.impact) {
      draft.facts.impact = previous.impact.replace(new RegExp('(?<![\\p{L}\\p{M}])' + number, 'iu'), change[1] || change[2]);
      if (draft.facts.impact === previous.impact && impacts.test(clean)) draft.facts.impact = trim(clean.slice(clean.indexOf(change[0]) + change[0].indexOf(change[1] || change[2])));
    } else {
      draft.facts.impact = candidate.impact || trim(clean.replace(/^[^:–-]+[:–-]\s*/u, ''));
    }
  } else if (candidate.time || explicitTime.test(clean)) {
    field = 'time';
    draft.facts.time = candidate.time || trim(clean.replace(explicitTime, ''));
  } else if (candidate.source || /^(?:source|स्रोत|ଉତ୍ସ)\s*[:–-]/iu.test(clean)) {
    field = 'source';
    draft.facts.source = candidate.source || trim(clean.replace(/^[^:–-]+[:–-]\s*/u, ''));
  } else if (/^(?:quote|quotation|उद्धरण|ଉଦ୍ଧୃତି)\s*[:–-]/iu.test(clean)) {
    field = 'quote';
    draft.facts.quote = trim(clean.replace(/^[^:–-]+[:–-]\s*/u, ''));
  } else if (candidate.event) {
    field = 'event';
    draft.facts.event = candidate.event;
  }
  if (!field || !draft.facts[field] || fold(draft.facts[field]) === fold(previous[field] || '')) {
    draft.facts = previous;
    return false;
  }
  if (['place', 'time', 'impact'].includes(field) && previous[field] && previous.event) {
    draft.facts.event = previous.event.replace(new RegExp(escapePattern(previous[field]), 'giu'), () => draft.facts[field]);
  }
  if (field === 'source') {
    draft.facts.direct = false;
    delete draft.facts.quote;
    draft.asked = draft.asked.filter(key => !['direct', 'quote'].includes(key));
  }
  draft.verified[field] = true;
  draft.approved = false;
  draft.receipt = '';
  return true;
}

const escapePattern = value => value.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
const ends = {en: '.', hi: '।', mr: '.', or: '।'};
const sentence = (value, lang) => trim(value) + ends[lang];

export function buildReport(draft, language = draft.language) {
  const facts = draft.facts;
  if (!facts.event) return null;
  const lang = locales[language] ? language : 'en';
  const place = facts.place || text(lang, 'unknown');
  let event = facts.event;
  for (const field of ['place', 'time']) {
    if (facts[field] && facts[field].length > 2) {
      const pattern = '(?:\\b(?:in|at|near)\\s+)?' + escapePattern(facts[field]) +
        '(?:\\s+(?:gaon(?:\\s+mein)?|गाँव(?:\\s+में)?|गांव(?:\\s+में)?|गावात|ଗାଁରେ))?';
      const stripped = trim(event.replace(new RegExp(pattern, 'iu'), '').replace(/\s{2,}/g, ' '));
      if (stripped.length > 6) event = stripped;
    }
  }
  const date = new Intl.DateTimeFormat(locales[lang], {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'}).format(new Date(draft.created));
  const eventAttribution = facts.witness ? text(lang, 'witnessed') : facts.source && facts.direct ? text(lang, 'attributed', facts.source) : text(lang, 'account');
  const body = [sentence(eventAttribution + ' — ' + event + (facts.time ? ' (' + facts.time + ')' : ''), lang)];
  if (facts.impact && !fold(event).includes(fold(facts.impact))) {
    const attribution = facts.impactWitness ? text(lang, 'witnessed') : facts.impactSource ? text(lang, 'attributed', facts.impactSource) : text(lang, 'unverified');
    body.push(sentence(attribution + ' — ' + facts.impact, lang));
  }
  const quotation = facts.source && facts.direct && facts.quote ? text(lang, 'said', facts.source) + ', “' + trim(facts.quote) + '”' : '';
  const tags = [text(lang, 'local')];
  if (/(?:bridge|road|pul|पुल|पूल|रस्ता|ସେତୁ|water|dam)/iu.test(event)) tags.push(text(lang, 'infra'));
  if (facts.impact || /(?:fire|accident|आग|अपघात|ଦୁର୍ଘଟଣା)/iu.test(event)) tags.push(text(lang, 'safety'));
  if (/(?:rain|flood|बारिश|बाढ़|पाऊस|ବନ୍ୟା)/iu.test(event)) tags.push(text(lang, 'weather'));
  if (/(?:school|electric|नगर|पंचायत|ବିଦ୍ୟାଳୟ)/iu.test(event)) tags.push(text(lang, 'civic'));
  const headlineEvent = event[0].toLocaleUpperCase(locales[lang]) + event.slice(1);
  const headline = [facts.place, headlineEvent, facts.impact && (facts.impactWitness || facts.impactSource) && !fold(event).includes(fold(facts.impact)) ? facts.impact : ''].filter(Boolean).join(' · ');
  return {headline, dateline: place + ' · ' + date, body, quotation, tags};
}

export function reportText(report) {
  return [report.headline, report.dateline, report.body.join(' '), report.quotation, report.tags.join(' · ')].filter(Boolean).join('\n\n');
}
