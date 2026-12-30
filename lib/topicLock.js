// Topic-lock: questions must match the requested class + subject + topic.
// Never substitute an unrelated bank. If nothing matches, return null/[]
// so the caller can block publishing and ask the teacher to retry.
//
// Audit 2026-12-30 (all subjects): Science/Physics previously mapped to a
// "light" domain, so Electricity/Life Processes/Chemical Reactions
// questions were rejected while Light questions passed for ANY Science or
// Physics topic. Domains are now subject-first with proper markers for
// every Class 10/12 subject, topic synonyms, and per-domain foreign
// rejection.

const STOP = new Set(['the','and','for','with','from','into','that','this','what','which','when','where','class','chapter','unit','topic','introduction','basics','basic','advanced','part','using','use','are','is','of','in','on','a','an','to','by','or','as','at','it','its','their','they','you','your','how','why','does','do','can','will','would','should','one','two','three','first','second','following','given','about','between','through','during','after','before','each','other','more','most','than','then','them','these','those','there','here','been','being','have','has','had','not','but','all','any','per','out','over','under','again','once','only','own','same','too','very','just','cbse','ncert','board','exam','important','questions','question','notes','revision','practice']);

export const normalizeText = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

// Light stemming so "equations" matches "equation", "sectors" matches
// "sector", "integrals" matches "integral", etc.
const stem = (w) => w
  .replace(/(ies)$/, 'y')
  .replace(/(ing|edly|edly|ed)$/, '')
  .replace(/(es|s)$/, '');

export const topicKeywords = (topic) =>
  [...new Set(normalizeText(topic).split(' ').filter(w => w.length > 2 && !STOP.has(w)))];

// Topic words whose questions use different vocabulary. Expanded keywords
// count as topic evidence (e.g. an Electricity question saying "resistor"
// or "ohm" without the word "electricity").
const TOPIC_SYNONYMS = {
  electricity: ['electric', 'current', 'voltage', 'resistor', 'resistance', 'ohm', 'circuit', 'battery', 'ampere', 'watt'],
  integrals: ['integral', 'integration', 'antiderivative'],
  probability: ['bayes', 'random', 'event', 'conditional'],
  trigonometry: ['sin', 'cos', 'tan', 'theta', 'angle'],
  quadratic: ['discriminant', 'roots', 'parabola'],
  identities: ['identity', 'factorise', 'factorize', 'squared'],
  algebraic: ['algebra', 'identity', 'expression'],
  electrochemistry: ['electrode', 'anode', 'cathode', 'galvanic', 'faraday', 'electrolysis', 'cell potential'],
  inheritance: ['dna', 'gene', 'codon', 'replication', 'chromosome', 'mrna'],
  molecular: ['dna', 'rna', 'codon', 'nucleotide'],
  nationalism: ['gandhi', 'gandhiji', 'satyagraha', 'non cooperation', 'salt march', 'dandi', 'rowlatt', 'chauri'],
  sectors: ['sector', 'gdp', 'tertiary', 'primary', 'secondary', 'unemployment'],
  economy: ['gdp', 'sector', 'unemployment', 'income'],
  grammar: ['verb', 'tense', 'reported', 'sentence', 'pronoun'],
  reported: ['reported speech', 'direct speech', 'indirect'],
  notice: ['notice', 'invitation', 'formal'],
  invitation: ['invitation', 'rsvp', 'formal'],
  writing: ['notice', 'invitation', 'letter', 'paragraph', 'format'],
  chemical: ['reaction', 'equation', 'oxidation', 'rusting', 'compound'],
  reactions: ['reaction', 'oxidation', 'reduction', 'combination', 'displacement'],
  life: ['alveoli', 'xylem', 'phloem', 'respiration', 'digestion', 'nephron', 'heart'],
  processes: ['respiration', 'digestion', 'excretion', 'transportation'],
  light: ['lens', 'mirror', 'focal', 'refraction', 'reflection', 'magnification'],
  reflection: ['mirror', 'image', 'focal'],
  refraction: ['lens', 'refractive', 'snell'],
  management: ['committee', 'fixture', 'tournament', 'bye', 'seeding'],
  sporting: ['tournament', 'fixture', 'committee', 'sport'],
  events: ['tournament', 'fixture', 'committee'],
  training: ['overload', 'fartlek', 'periodisation', 'endurance', 'interval'],
  physiology: ['cardiac', 'muscle fibre', 'heart rate', 'stroke volume'],
  injuries: ['sprain', 'strain', 'ligament', 'fracture', 'price'],
  biomechanics: ['lever', 'projectile', 'friction', 'centre of gravity', 'newton'],
  measurement: ['bmi', 'fitness test', 'harvard step', 'sit and reach'],
  nutrition: ['diet', 'protein', 'carbohydrate', 'glycogen', 'vitamin'],
  psychology: ['motivation', 'personality', 'aggression', 'anxiety', 'goal'],
  yoga: ['asana', 'pranayama', 'shavasana'],
  women: ['menarche', 'osteoporosis', 'female athlete'],
  children: ['motor development', 'growth', 'special needs'],
  partnership: ['partner', 'profit sharing', 'capital account', 'goodwill'],
  accountancy: ['ledger', 'debit', 'credit', 'balance sheet', 'journal'],
  management2: ['planning', 'organising', 'staffing', 'directing', 'controlling'],
  income: ['national income', 'gdp', 'gnp', 'multiplier'],
  python: ['python', 'list', 'tuple', 'dictionary', 'function', 'loop'],
};

const expandedKeywords = (topic) => {
  const base = topicKeywords(topic);
  const extra = base.flatMap(k => TOPIC_SYNONYMS[k] || []);
  return [...new Set([...base, ...extra])];
};

// Strong domain markers per subject. A question carrying another domain's
// markers while carrying none of the requested domain's markers (and no
// topic keyword) is off-topic, even if a tag was stamped with the
// requested topic name.
export const DOMAIN_MARKERS = {
  pe: ['tournament','fixture','fixtures','bye','byes','seeding','knockout','league','committee','sporting','athlete','athletes','training','coach','coaching','physical education','muscle fibre','cardiac output','biomechanics','projectile','plyometric','fartlek','periodisation','periodization','overload','sprain','ligament','rehabilitation','paralympics','special olympics','menarche','osteoporosis','harvard step','sit and reach','asana','pranayama','shavasana','bhujangasana','cobra pose','kapalbhati','yoga','female athlete','motor development','scoliosis','fitness test','endurance training','interval training','circuit training','isometric','isotonic','isokinetic','acceleration runs','pace runs','chair stand','senior citizen fitness','cwsn','special needs','inclusion in sports','sports nutrition','carbohydrate loading','intrinsic motivation','hostile aggression','big five'],
  physics: ['lens','mirror','focal length','refraction','reflection','refractive index','magnification','convex','concave','optics','prism','dispersion','principal axis','optical centre','optical center','electric current','voltage','resistor','resistance','ohm','kirchhoff','wheatstone','circuit','ampere','resistivity','drift velocity','capacitor','magnetic field','electromagnetic','photoelectric','photon','wavelength','frequency','velocity','acceleration','momentum','gravitation','semiconductor','diode','transistor','alternating current','transformer','electric charge','coulomb','potential difference','electric power','joule heating','series combination','parallel combination','battery','ammeter','voltmeter','galvanometer','potentiometer','meter bridge'],
  chemistry: ['acid','alkali','chemical reaction','molecule','atom','electron','oxidation','reduction','redox','electrochemistry','organic compound','carbon compound','periodic table','mole concept','solution','ph value','electrode','anode','cathode','galvanic cell','electrolytic','faraday','electrolysis','standard hydrogen electrode','cell potential','nernst','chemical equation','combination reaction','decomposition','displacement reaction','rusting','corrosion','covalent','ionic bond','hydrocarbon','functional group','titration','molarity','catalyst','isomer','alkane','alkene','ester','saponification','metals and non metals','reactivity series','molar conductivity','electrolyte','conductivity','dilution'],
  biology: ['cell','dna','rna','gene','photosynthesis','respiration','organism','evolution','heredity','mendel','enzyme','chromosome','alveoli','xylem','phloem','nephron','codon','replication','transcription','translation','nucleotide','adenine','thymine','guanine','cytosine','pulmonary','digestion','excretion','transpiration','stomata','chlorophyll','mitochondria','ribosome','genotype','phenotype','dominant trait','recessive','pedigree','contraception','reproduction','pollen','ovary','hormone','neuron','synapse','ecosystem','biodiversity','vaccination','immunity'],
  maths: ['equation','quadratic','trigonometry','triangle','probability','integral','derivative','algebra','geometry','polynomial','arithmetic progression','coordinate geometry','circle','theorem','sin ','cos ','tan ','discriminant','roots of','parabola','bayes','conditional probability','mutually exclusive','independent events','p not a','sample space','random experiment','definite integral','area under','antiderivative','differentiation','matrix','determinant','vector','straight line','conic','ellipse','hyperbola','logarithm','factorisation','factorization','identity','squared','hypotenuse','perpendicular','parallel lines','similar triangles','surface area','volume of','mean median mode','standard deviation','linear programming','relation and function','inverse trigonometric'],
  english: ['grammar','verb','noun','adjective','adverb','pronoun','reported speech','direct speech','notice writing','formal invitation','poem','prose','comprehension','sentence','tense','active voice','passive voice','error correction','subject verb','neither of','issuing authority','rsvp','third person','letter writing','paragraph writing','extract based','poet','stanza','metaphor','simile','alliteration','character sketch','summary writing','debate writing','article writing','foreshadowing','denouement','climax','protagonist','narrative','inciting incident','plot structure','falling action'],
  social: ['nationalism','constitution','democracy','sectors of the economy','agriculture','industry','freedom struggle','parliament','map work','gandhiji','satyagraha','non cooperation','civil disobedience','salt march','dandi','rowlatt','chauri chaura','jallianwala','khilafat','gdp','tertiary sector','primary sector','secondary sector','disguised unemployment','federalism','judiciary','legislature','resources and development','minerals','manufacturing','lifelines of national economy','political parties','gender religion and caste','globalisation','consumer rights','money and credit','development goals','sustainable development','soil','climate','monsoon','river','dam','power sharing','decentralisation'],
  hindi: ['vyakaran','sandhi','samas','muhavara','paryayvachi','vilom','sangya','sarvanam','visheshan','kriya','upsarg','pratyay','alankar','doha','kavita','path','lekhak','hindi','devanagari'],
  commerce: ['partnership','goodwill','capital account','current account','balance sheet','ledger','journal entry','debit','credit','depreciation','share capital','debenture','cash flow','ratio analysis','planning function','organising','staffing','directing','controlling','marketing management','consumer protection','entrepreneurship','national income','gdp','gnp','multiplier','aggregate demand','aggregate supply','money and banking','foreign exchange','government budget','balance of payments','unity of command','unity of direction','fayol','scientific management','principles of management','management function','span of control','delegation','centralisation','decentralisation in management','deciding in advance','what to do and how to do it','right person on the right job'],
  computer: ['python','algorithm','data structure','list in python','tuple','dictionary','function definition','for loop','while loop','sql','database','table query','network','protocol','operating system','binary','stack','queue','sorting','file handling','exception handling','object oriented','class and object'],
};

// Science (Class 10) spans physics/chemistry/biology: pick the sub-domain
// from the topic so Electricity is judged as physics, Life Processes as
// biology, Chemical Reactions as chemistry.
const scienceSubDomain = (topic) => {
  const t = normalizeText(topic);
  if (/light|reflect|refract|lens|mirror|electric|magnet|current|optics|sound|motion|force|gravitation|energy|work and/.test(t)) return 'physics';
  if (/chemical|acid|base|salt|metal|carbon|periodic|reaction|atom|molecule|bond/.test(t)) return 'chemistry';
  if (/life|cell|heredity|evolution|reproduction|organism|plant|human|environment|ecosystem|control and coordination/.test(t)) return 'biology';
  return null;
};

export const detectDomain = ({ subject = '', topic = '' } = {}) => {
  const s = normalizeText(subject);
  const t = normalizeText(topic);
  // Subject first: the teacher's chosen subject decides the domain. A PE
  // topic typed under Science is a subject mismatch (handled by the
  // classroom guard), not silently reclassified.
  if (/physical education|sports|^pe$/.test(s)) return 'pe';
  if (/physics/.test(s)) return 'physics';
  if (/chem/.test(s)) return 'chemistry';
  if (/biolog|botany|zoology/.test(s)) return 'biology';
  if (/math/.test(s)) return 'maths';
  if (/english|literature|writing/.test(s)) return 'english';
  if (/social|history|geography|civics|political science/.test(s)) return 'social';
  if (/hindi/.test(s)) return 'hindi';
  if (/accountancy|business|economics|commerce/.test(s)) return 'commerce';
  if (/computer|informatics/.test(s)) return 'computer';
  if (/science/.test(s)) return scienceSubDomain(topic);
  if (s) return null;
  // No subject given: fall back to topic signals.
  if (PE_BANKS.some(b => b.match.some(m => t.includes(m)))) return 'pe';
  return scienceSubDomain(topic);
};


// Sub-topic groups inside one subject: a Light (optics) question must not
// pass for Electricity just because both are physics, and vice versa.
const SUBTOPICS = [
  { id: 'optics', topicRe: /light|reflect|refract|lens|mirror|optics/, markers: ['lens','mirror','focal','refraction','reflection','refractive','magnification','convex','concave','prism','dispersion','optical centre','optical center','principal axis'] },
  { id: 'electricity', topicRe: /electric|current|circuit|ohm|kirchhoff/, markers: ['electric current','voltage','resistor','resistance','ohm','kirchhoff','wheatstone','circuit','ampere','resistivity','drift velocity','potentiometer','ammeter','voltmeter','electric power','joule heating','battery'] },
  { id: 'electrochemistry', topicRe: /electrochem|galvanic|electroly/, markers: ['electrode','anode','cathode','galvanic','faraday','electrolysis','cell potential','molar conductivity','standard hydrogen electrode'] },
  { id: 'chemical-reactions', topicRe: /chemical reaction|redox|rusting/, markers: ['combination reaction','decomposition','displacement reaction','rusting','corrosion','redox','oxidation','chemical equation'] },
  { id: 'inheritance', topicRe: /inheritance|molecular basis|genetic/, markers: ['dna','codon','replication','transcription','nucleotide','adenine','thymine','mrna','genetic code'] },
  { id: 'life-processes', topicRe: /life processes|digestion|respiration|excretion/, markers: ['alveoli','xylem','phloem','nephron','pulmonary','digestion','excretion','transpiration','stomata','villi'] },
  { id: 'quadratic', topicRe: /quadratic/, markers: ['quadratic','discriminant','parabola','roots of'] },
  { id: 'trigonometry', topicRe: /trigonometry|heights and distances/, markers: ['sin ','cos ','tan ','theta','trigonometric','angle of elevation','angle of depression'] },
  { id: 'integrals', topicRe: /integral|area under/, markers: ['integral','integration','antiderivative','area under'] },
  { id: 'probability', topicRe: /probability|bayes/, markers: ['probability','bayes','mutually exclusive','independent events','sample space','conditional'] },
  { id: 'grammar', topicRe: /grammar|reported speech|error correction/, markers: ['reported speech','direct speech','verb','tense','pronoun','subject verb','neither of'] },
  { id: 'writing', topicRe: /notice|invitation|writing skills|letter writing/, markers: ['notice','invitation','issuing authority','rsvp','formal invitation','third person'] },
  { id: 'nationalism', topicRe: /nationalism|freedom struggle/, markers: ['gandhiji','satyagraha','non cooperation','civil disobedience','salt march','dandi','rowlatt','chauri chaura','jallianwala','khilafat'] },
  { id: 'sectors', topicRe: /sectors|gdp|unemployment/, markers: ['tertiary sector','primary sector','secondary sector','disguised unemployment','gdp','final goods'] },
];


// Word-boundary phrase match: plain substring made "rna" match inside
// "tournament" and "gene" inside "general", letting foreign questions pass.
const phraseHit = (hay, phrase) => {
  const needle = normalizeText(phrase);
  if (!needle) return false;
  const re = new RegExp(`(^| )${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?( |$)`);
  return re.test(` ${hay} `);
};

const questionHaystack = (q) => normalizeText([
  q?.text || q?.question || '',
  ...(Array.isArray(q?.options) ? q.options : []),
  q?.explanation || '',
  q?.contextMaterial || '',
].join(' '));

export function validateTopicLock(questions, { subject = '', topic = '', gradeLevel = '' } = {}) {
  const list = Array.isArray(questions) ? questions : [];
  const domain = detectDomain({ subject, topic });
  const keywords = expandedKeywords(topic);
  const ownMarkers = domain ? DOMAIN_MARKERS[domain] || [] : [];

  const relevant = [];
  const offTopicIndexes = [];
  list.forEach((q, i) => {
    const hay = questionHaystack(q);
    const hayStems = new Set(hay.split(' ').map(stem));
    const keywordHits = keywords.filter(k =>
      phraseHit(hay, k) || (!k.includes(' ') && hayStems.has(stem(k)))).length;
    const ownHits = ownMarkers.filter(m => phraseHit(hay, m)).length;
    // Strongest foreign domain: a question full of another subject's
    // markers with no evidence for this subject/topic is off-topic.
    let foreignBest = 0;
    for (const [d, markers] of Object.entries(DOMAIN_MARKERS)) {
      if (d === domain) continue;
      const hits = markers.filter(m => phraseHit(hay, m)).length;
      if (hits > foreignBest) foreignBest = hits;
    }
    const evidence = keywordHits + ownHits;
    // Sub-topic guard: another sub-topic's markers with none of the
    // requested sub-topic's markers means wrong chapter, same subject.
    const wantedSub = SUBTOPICS.find(x => x.topicRe.test(normalizeText(topic)));
    let subTopicMismatch = false;
    if (wantedSub) {
      const wantedHits = wantedSub.markers.filter(m => phraseHit(hay, m)).length;
      const otherSubHits = Math.max(0, ...SUBTOPICS
        .filter(x => x.id !== wantedSub.id)
        .map(x => x.markers.filter(m => phraseHit(hay, m)).length));
      subTopicMismatch = wantedHits === 0 && otherSubHits >= 1;
    }
    const ok = evidence >= 1 && !subTopicMismatch
      && !(foreignBest >= 2 && evidence === 0)
      && !(foreignBest >= 3 && foreignBest > evidence + 1);
    if (ok) relevant.push(q); else offTopicIndexes.push(i);
  });

  return {
    ok: list.length > 0 && offTopicIndexes.length === 0,
    domain,
    relevant,
    relevantCount: relevant.length,
    total: list.length,
    offTopicIndexes,
    label: `${gradeLevel ? `Class ${gradeLevel} · ` : ''}${subject ? `${subject} · ` : ''}${topic}`,
  };
}

const q = (text, options, correctIndex, explanation, topicTag) => ({
  type: 'MCQ', text, question: text, options, correctIndex, explanation, topicTag,
  chapterTag: topicTag, inquiryPrompt: '',
});

export const PE_BANKS = [
  {
    id: 'management-of-sporting-events',
    title: 'Management of Sporting Events',
    match: ['management of sporting', 'sporting events', 'tournament management', 'event management'],
    questions: [
      q('Which committee is responsible for the opening and closing ceremonies, mementos and certificates in a sporting event?',
        ['Finance Committee', 'Committee for Ceremonies and Decoration', 'Transport Committee', 'Committee on Entries and Fixtures'], 1,
        'The Committee for Ceremonies and Decoration arranges opening/closing ceremonies, awards, mementos and venue decoration.', 'Management of Sporting Events'),
      q('In a knockout tournament with 13 teams, how many byes are given in the first round?',
        ['1 bye', '2 byes', '3 byes', '5 byes'], 2,
        'Byes = next power of two minus number of teams = 16 − 13 = 3 byes.', 'Management of Sporting Events'),
      q('What is the main work of the Committee on Entries and Fixtures?',
        ['Providing medical facilities', 'Scrutinising entries and preparing fixtures', 'Arranging accommodation', 'Handling publicity and press'], 1,
        'This committee receives and checks entries and draws the fixtures/schedule of matches.', 'Management of Sporting Events'),
      q('In a single league (round-robin) tournament with 8 teams, how many matches are played in total?',
        ['14 matches', '21 matches', '28 matches', '56 matches'], 2,
        'League matches = n(n−1)/2 = 8×7/2 = 28 matches.', 'Management of Sporting Events'),
      q('Why is seeding given to strong teams in a knockout fixture?',
        ['To give them extra rest days', 'So strong teams do not meet each other in the early rounds', 'To reduce the number of matches', 'To give them a bye in every round'], 1,
        'Seeding places strong teams in separate quarters/halves so they meet only in later rounds, keeping the tournament balanced.', 'Management of Sporting Events'),
    ],
  },
  {
    id: 'training-in-sports',
    title: 'Training in Sports',
    match: ['training in sports', 'sports training', 'training methods'],
    questions: [
      q('The principle of overload in sports training means:',
        ['Training without rest', 'Increasing training load gradually beyond the normal level', 'Training only with heavy weights', 'Skipping warm-up'], 1,
        'Overload means applying a load greater than normal, increased gradually, so the body adapts and improves.', 'Training in Sports'),
      q('Fartlek training is best described as:',
        ['Fixed-interval sprinting on a track', 'Speed play with varying pace over natural terrain', 'Weight training in a gym', 'Static stretching'], 1,
        'Fartlek is Swedish for speed play — continuous running with self-selected changes of pace, usually outdoors.', 'Training in Sports'),
      q('In periodisation, the longest training cycle, usually of one year, is called:',
        ['Micro cycle', 'Meso cycle', 'Macro cycle', 'Mini cycle'], 2,
        'A macro cycle is the long-term plan (about a year); meso cycles are weeks/months and micro cycles about a week.', 'Training in Sports'),
      q('Plyometric training mainly develops:',
        ['Flexibility', 'Explosive power', 'Aerobic endurance only', 'Balance only'], 1,
        'Plyometrics use rapid stretch-shortening movements like jumping and bounding to develop explosive power.', 'Training in Sports'),
      q('Interval training improves endurance mainly because:',
        ['Work is done in bouts with incomplete recovery between repetitions', 'Athletes rest completely after every repetition', 'It uses only slow continuous running', 'Heart rate stays at resting level'], 0,
        'Repeated work bouts with incomplete recovery keep the heart rate high and train aerobic/anaerobic endurance.', 'Training in Sports'),
    ],
  },
  {
    id: 'physiology-and-injuries',
    title: 'Physiology and Injuries in Sports',
    match: ['physiology', 'injuries in sports', 'sports injuries'],
    questions: [
      q('Cardiac output is calculated as:',
        ['Heart rate × stroke volume', 'Heart rate ÷ stroke volume', 'Stroke volume ÷ blood pressure', 'Heart rate × blood pressure'], 0,
        'Cardiac output = heart rate × stroke volume, the blood pumped by the heart per minute.', 'Physiology and Injuries in Sports'),
      q('Slow-twitch muscle fibres are best suited for:',
        ['One maximal jump', 'Long-duration endurance activity', 'Heavy single lifts', 'Fast sprint starts only'], 1,
        'Slow-twitch (red) fibres resist fatigue and suit endurance events like long-distance running.', 'Physiology and Injuries in Sports'),
      q('A sprain is an injury to which structure?',
        ['Muscle belly', 'Ligament', 'Bone', 'Tendon only'], 1,
        'A sprain is stretching/tearing of a ligament; a strain affects muscle or tendon.', 'Physiology and Injuries in Sports'),
      q('The immediate first-aid principle PRICE for a soft-tissue injury includes:',
        ['Heat and massage at once', 'Protection, Rest, Ice, Compression, Elevation', 'Running through the pain', 'Tight plaster immediately'], 1,
        'PRICE — Protection, Rest, Ice, Compression and Elevation — limits swelling in the first stage.', 'Physiology and Injuries in Sports'),
      q('Muscle cramp during a match is most commonly linked to:',
        ['Excess sleep', 'Fatigue and loss of water and salts', 'Too much warm-up', 'Strong bones'], 1,
        'Fatigue, dehydration and electrolyte loss disturb muscle contraction and cause cramps.', 'Physiology and Injuries in Sports'),
    ],
  },
  {
    id: 'biomechanics',
    title: 'Biomechanics and Sports',
    match: ['biomechanics', 'biomechanic'],
    questions: [
      q('For maximum range of a projectile, when release and landing heights are equal, the ideal angle of projection is about:',
        ['30 degrees', '45 degrees', '60 degrees', '90 degrees'], 1,
        'Range is maximum near 45 degrees when release and landing heights are the same.', 'Biomechanics and Sports'),
      q('Spikes on running shoes mainly increase:',
        ['Air resistance', 'Friction with the ground', 'Body weight', 'Centre of gravity height'], 1,
        'Spikes grip the surface, increasing friction so the foot does not slip while pushing off.', 'Biomechanics and Sports'),
      q('In a third-class lever, which arrangement is correct?',
        ['Fulcrum in the middle', 'Load in the middle', 'Effort in the middle', 'No fulcrum'], 2,
        'Third-class lever: effort lies between fulcrum and load, e.g. elbow flexion with biceps.', 'Biomechanics and Sports'),
      q('A gymnast lowers the centre of gravity and widens the base mainly to:',
        ['Increase speed', 'Increase stability and balance', 'Reduce friction', 'Increase projectile range'], 1,
        'Lower centre of gravity and wider base make the body more stable.', 'Biomechanics and Sports'),
      q('A swimmer pushes water backwards to move forwards. This uses:',
        ["Newton's first law only", "Newton's third law of motion", 'Law of gravitation', 'Law of inertia of rest only'], 1,
        'Action–reaction: pushing water back produces an equal forward reaction on the swimmer.', 'Biomechanics and Sports'),
    ],
  },
  {
    id: 'test-and-measurement',
    title: 'Test and Measurement in Sports',
    match: ['test and measurement', 'measurement in sports', 'fitness test'],
    questions: [
      q('Body Mass Index (BMI) is calculated as:',
        ['Height in metres ÷ weight in kg', 'Weight in kg ÷ (height in metres)²', 'Weight in kg × height in metres', 'Waist ÷ hip circumference'], 1,
        'BMI = weight (kg) divided by square of height (m).', 'Test and Measurement in Sports'),
      q('The Harvard Step Test is used to measure:',
        ['Flexibility', 'Cardiovascular fitness', 'Reaction time', 'Muscular strength'], 1,
        'Harvard Step Test measures cardiovascular endurance from pulse recovery after stepping.', 'Test and Measurement in Sports'),
      q('Sit and Reach test measures:',
        ['Speed', 'Lower-back and hamstring flexibility', 'Agility', 'Power'], 1,
        'Sit and Reach assesses flexibility of the lower back and hamstrings.', 'Test and Measurement in Sports'),
      q('Which test is commonly used to measure speed?',
        ['50 m standing start dash', 'Standing broad jump', 'Shuttle run', 'Medicine ball throw'], 0,
        'The 50 m dash measures sprinting speed; shuttle run measures agility.', 'Test and Measurement in Sports'),
      q('A test that measures what it claims to measure is said to have:',
        ['Reliability only', 'Validity', 'Objectivity only', 'Norms'], 1,
        'Validity means the test truly measures the quality it is meant to measure.', 'Test and Measurement in Sports'),
    ],
  },
  {
    id: 'sports-and-nutrition',
    title: 'Sports and Nutrition',
    match: ['sports and nutrition', 'nutrition'],
    questions: [
      q('Carbohydrate loading before an endurance event mainly aims to:',
        ['Reduce body weight quickly', 'Increase muscle glycogen stores', 'Build muscle size', 'Remove body fat'], 1,
        'Carb loading increases glycogen stored in muscles and liver for prolonged exercise.', 'Sports and Nutrition'),
      q('Which nutrient is most important for growth and repair of body tissues?',
        ['Carbohydrates', 'Fats', 'Proteins', 'Vitamins'], 2,
        'Proteins provide amino acids for growth, repair and maintenance of tissues.', 'Sports and Nutrition'),
      q('Iron deficiency in athletes most directly causes:',
        ['Anaemia and reduced oxygen carrying capacity', 'Stronger bones', 'Better endurance', 'Weight gain'], 0,
        'Iron is needed for haemoglobin; deficiency causes anaemia and early fatigue.', 'Sports and Nutrition'),
      q('During long exercise in heat, the most important immediate need is:',
        ['Extra protein', 'Water and electrolytes', 'Extra fat', 'Vitamin tablets'], 1,
        'Sweat losses must be replaced with water and salts to prevent dehydration.', 'Sports and Nutrition'),
      q('A balanced diet means:',
        ['Only protein-rich food', 'All nutrients in correct proportion for the individual', 'Skipping breakfast', 'Eating the same food daily'], 1,
        'A balanced diet contains all essential nutrients in the right amounts for age, sex and activity.', 'Sports and Nutrition'),
    ],
  },
  {
    id: 'psychology-and-sports',
    title: 'Psychology and Sports',
    match: ['psychology', 'sports psychology'],
    questions: [
      q('Intrinsic motivation in sport comes from:',
        ['Prize money', 'Personal satisfaction and enjoyment of the activity', 'Fear of punishment', 'Spectator applause only'], 1,
        'Intrinsic motivation is internal — enjoyment, mastery and satisfaction.', 'Psychology and Sports'),
      q('In the Big Five personality model, which is one of the five traits?',
        ['Aggression', 'Conscientiousness', 'Motivation', 'Anxiety'], 1,
        'Big Five: Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism.', 'Psychology and Sports'),
      q('Hostile aggression in sport is mainly aimed at:',
        ['Winning the point', 'Harming the opponent', 'Improving technique', 'Following rules'], 1,
        'Hostile aggression intends harm; instrumental aggression is used as a means to win.', 'Psychology and Sports'),
      q('A SMART goal in sports should be:',
        ['Vague and long-term only', 'Specific, Measurable, Achievable, Realistic and Time-bound', 'Set only by spectators', 'Changed every day'], 1,
        'SMART goals are Specific, Measurable, Achievable, Realistic/Relevant and Time-bound.', 'Psychology and Sports'),
      q('Excessive pre-competition anxiety usually:',
        ['Always improves performance', 'Can disturb concentration and performance', 'Has no effect', 'Increases muscle strength permanently'], 1,
        'Very high anxiety narrows attention and harms decision-making and performance.', 'Psychology and Sports'),
    ],
  },
  {
    id: 'yoga',
    title: 'Yoga as Preventive Measure for Lifestyle Disease',
    match: ['yoga'],
    questions: [
      q('Pranayama mainly deals with:',
        ['Physical postures only', 'Breathing techniques', 'Diet charts', 'Meditation objects'], 1,
        'Pranayama is the practice of controlled breathing.', 'Yoga'),
      q('Shavasana is most helpful for:',
        ['Building arm strength', 'Relaxation and reducing stress/hypertension symptoms', 'Improving sprint speed', 'Increasing height'], 1,
        'Shavasana promotes deep relaxation and helps manage stress and blood pressure.', 'Yoga'),
      q('Bhujangasana (cobra pose) is commonly recommended to help with:',
        ['Back pain and spinal stiffness', 'Eye defects', 'Hearing loss', 'Fractures'], 0,
        'Bhujangasana strengthens back muscles and improves spinal flexibility.', 'Yoga'),
      q('Which practice should a person with uncontrolled hypertension avoid without medical advice?',
        ['Shavasana', 'Forceful Kapalbhati and breath retention', 'Slow walking', 'Gentle stretching'], 1,
        'Forceful breathing and retention can raise blood pressure and need medical guidance.', 'Yoga'),
      q('Regular yoga practice helps prevent lifestyle diseases mainly by:',
        ['Replacing all medicine', 'Improving flexibility, stress control, weight and metabolic health', 'Increasing appetite only', 'Reducing sleep need'], 1,
        'Yoga supports weight, stress, flexibility and metabolic health, reducing lifestyle-disease risk.', 'Yoga'),
    ],
  },
  {
    id: 'children-and-women',
    title: 'Children and Women in Sports',
    match: ['children and women', 'women in sports', 'female athlete'],
    questions: [
      q('The Female Athlete Triad consists of:',
        ['Low energy availability, menstrual disturbance and low bone density', 'Speed, strength and stamina', 'Anaemia, asthma and allergy', 'Obesity, diabetes and hypertension'], 0,
        'The triad links disordered eating/low energy, amenorrhoea and osteoporosis risk.', 'Children and Women in Sports'),
      q('Menarche refers to:',
        ['First menstrual period', 'End of growth', 'First pregnancy', 'Menopause'], 0,
        'Menarche is the first occurrence of menstruation.', 'Children and Women in Sports'),
      q('Osteoporosis is a condition of:',
        ['Excess bone density', 'Weak and porous bones', 'Muscle swelling', 'Joint infection'], 1,
        'In osteoporosis bones lose density and become fragile.', 'Children and Women in Sports'),
      q('For children, motor development is best supported by:',
        ['Only heavy weight training', 'Varied play, fundamental movement skills and age-appropriate activity', 'No physical activity', 'Only competition'], 1,
        'Children need varied movement experiences to build fundamental motor skills.', 'Children and Women in Sports'),
      q('Scoliosis is:',
        ['Forward rounding of upper back', 'Sideways curvature of the spine', 'Excess inward curve of lower back', 'Flat feet'], 1,
        'Scoliosis is lateral (sideways) curvature of the spine.', 'Children and Women in Sports'),
    ],
  },
  {
    id: 'cwsn',
    title: 'Physical Education and Sports for CWSN',
    match: ['cwsn', 'children with special needs', 'adapted physical', 'inclusive'],
    questions: [
      q('CWSN stands for:',
        ['Children With Special Needs', 'Central Women Sports Network', 'Children Without Sports Needs', 'Coaches With Special Notes'], 0,
        'CWSN = Children With Special Needs.', 'Physical Education and Sports for CWSN'),
      q('The Paralympic Games are organised for:',
        ['School children only', 'Athletes with disabilities', 'Veteran athletes', 'University students'], 1,
        'Paralympics are the major international games for athletes with disabilities.', 'Physical Education and Sports for CWSN'),
      q('Special Olympics mainly serves athletes with:',
        ['Visual impairment only', 'Intellectual disabilities', 'Hearing impairment only', 'Physical injuries only'], 1,
        'Special Olympics provides sports training and competition for people with intellectual disabilities.', 'Physical Education and Sports for CWSN'),
      q('Inclusive physical education means:',
        ['Separate classes for every child', 'Children with and without disabilities learning and playing together with adaptations', 'No rules in games', 'Only theory classes'], 1,
        'Inclusion adapts activities so all children participate together.', 'Physical Education and Sports for CWSN'),
      q('Classification in para-sports is done mainly to:',
        ['Rank countries', 'Group athletes by functional ability for fair competition', 'Select coaches', 'Fix ticket prices'], 1,
        'Classification groups athletes by how impairment affects performance, ensuring fairness.', 'Physical Education and Sports for CWSN'),
    ],
  },
];

export function getPeBank(topic) {
  const t = normalizeText(topic);
  return PE_BANKS.find(b => b.match.some(m => t.includes(m))) || null;
}

export function isPeSubject(subject) {
  return /physical education|sports|^pe$/.test(normalizeText(subject));
}
