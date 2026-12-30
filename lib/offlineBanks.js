// Matched offline question banks for every Class 10/12 subject.
//
// Topic-lock rule: an offline set is returned ONLY when class + subject +
// topic all match a bank below. Otherwise the caller must block and ask
// for a retry — never substitute an unrelated bank (the original bug
// served Light questions for a Class 12 PE topic, and later audit found
// Science/Physics topics had no bank at all while English "writing"
// topics received plot-structure questions).
//
// Board-topic banks reuse the 3 verified sample questions from
// boardTopics.js plus 2 additional original questions each = 5 per topic.
import { BOARD_TOPICS } from './boardTopics.js';
import { PE_BANKS, normalizeText } from './topicLock.js';

const q = (text, options, correctIndex, explanation, topicTag) => ({
  type: 'MCQ', text, question: text, options, correctIndex, explanation, topicTag,
  chapterTag: topicTag, inquiryPrompt: '',
});

// Two extra original questions per board topic (verified answers).
const EXTRA = {
  'cbse-class-12-physical-education-training-in-sports': [
    q('Interval training improves endurance mainly because:', ['Work is done in bouts with incomplete recovery between repetitions', 'Athletes rest completely after every repetition', 'It uses only slow continuous running', 'Heart rate stays at resting level'], 0, 'Repeated work bouts with incomplete recovery keep heart rate high and train endurance.', 'Training in Sports'),
    q('In periodisation, the longest training cycle, usually of one year, is called:', ['Micro cycle', 'Meso cycle', 'Macro cycle', 'Mini cycle'], 2, 'Macro cycle is the long-term plan of about a year; meso is weeks/months, micro about a week.', 'Training in Sports'),
  ],
  'cbse-class-12-physical-education-physiology-and-injuries': [
    q('Cardiac output is calculated as:', ['Heart rate x stroke volume', 'Heart rate / stroke volume', 'Stroke volume / blood pressure', 'Heart rate x blood pressure'], 0, 'Cardiac output = heart rate x stroke volume, blood pumped per minute.', 'Physiology and Injuries in Sports'),
    q('The immediate first-aid principle PRICE for a soft-tissue injury includes:', ['Heat and massage at once', 'Protection, Rest, Ice, Compression, Elevation', 'Running through the pain', 'Tight plaster immediately'], 1, 'PRICE limits swelling in the first stage of a soft-tissue injury.', 'Physiology and Injuries in Sports'),
  ],
  'cbse-class-12-physical-education-biomechanics': [
    q('For maximum range of a projectile with equal release and landing heights, the ideal angle of projection is about:', ['30 degrees', '45 degrees', '60 degrees', '90 degrees'], 1, 'Projectile range is maximum near 45 degrees when release and landing heights are equal.', 'Biomechanics and Sports'),
    q('A gymnast lowers the centre of gravity and widens the base mainly to:', ['Increase speed', 'Increase stability and balance', 'Reduce friction', 'Increase projectile range'], 1, 'Lower centre of gravity and a wider base increase stability.', 'Biomechanics and Sports'),
  ],
  'cbse-class-12-physical-education-test-and-measurement': [
    q('The Harvard Step Test is used to measure:', ['Flexibility', 'Cardiovascular fitness', 'Reaction time', 'Muscular strength'], 1, 'Harvard Step Test measures cardiovascular endurance from pulse recovery after stepping.', 'Test and Measurement in Sports'),
    q('A test that measures what it claims to measure is said to have:', ['Reliability only', 'Validity', 'Objectivity only', 'Norms'], 1, 'Validity means the test truly measures the quality it is meant to measure.', 'Test and Measurement in Sports'),
  ],
  'cbse-class-10-maths-trigonometry': [
    q('If tan A = 1, then the value of A (acute) is:', ['30 degrees', '45 degrees', '60 degrees', '90 degrees'], 1, 'tan 45 degrees = 1, so A = 45 degrees.', 'Introduction to Trigonometry'),
    q('In a right triangle, sin of an acute angle equals:', ['Adjacent / Hypotenuse', 'Opposite / Hypotenuse', 'Opposite / Adjacent', 'Hypotenuse / Opposite'], 1, 'sin = opposite side divided by hypotenuse.', 'Introduction to Trigonometry'),
  ],
  'cbse-class-10-maths-quadratic-equations': [
    q('The sum of the roots of 2x squared - 8x + 6 = 0 is:', ['3', '4', '-4', '6'], 1, 'Sum of roots = -b/a = 8/2 = 4.', 'Quadratic Equations'),
    q('Which of these is a quadratic equation?', ['x + 3 = 0', 'x squared + 2x + 1 = 0', 'x cubed - 1 = 0', '1/x + 2 = 0'], 1, 'A quadratic equation has degree 2: ax squared + bx + c = 0 with a not zero.', 'Quadratic Equations'),
  ],
  'cbse-class-12-maths-integrals-and-area': [
    q('Integral of 1/x dx (x > 0) is:', ['log x + C', '1/x squared + C', 'x log x + C', 'e to the power x + C'], 0, 'The antiderivative of 1/x is log |x| + C.', 'Integrals and Area Under Curves'),
    q('Definite integral of x dx from 0 to 2 equals:', ['1', '2', '4', '0'], 1, 'Integral of x dx = x squared/2; from 0 to 2 gives 4/2 - 0 = 2.', 'Integrals and Area Under Curves'),
  ],
  'cbse-class-12-maths-probability-bayes-theorem': [
    q('If P(A) = 0.4, then P(not A) equals:', ['0.4', '0.6', '1.4', '0'], 1, 'P(not A) = 1 - P(A) = 1 - 0.4 = 0.6.', 'Probability and Bayes Theorem'),
    q('Two events A and B are mutually exclusive when:', ['P(A and B) = 0', 'P(A) = P(B)', 'P(A|B) = P(A)', 'P(A or B) = 0'], 0, 'Mutually exclusive events cannot happen together, so P(A and B) = 0.', 'Probability and Bayes Theorem'),
  ],
  'cbse-class-10-science-light-reflection-refraction': [
    q('A convex lens has focal length 15 cm. An object at 30 cm in front forms an image:', ['At 30 cm on the other side, real, inverted, same size', 'At 15 cm on the same side, virtual', 'At infinity', 'At 10 cm, virtual and erect'], 0, 'Object at 2F of a convex lens forms a real, inverted, same-size image at 2F on the other side.', 'Light Reflection and Refraction'),
    q('The refractive index of diamond is 2.42. This means:', ['Speed of light in vacuum is 2.42 times speed in diamond', 'Light is 2.42 times faster in diamond than air', 'Diamond reflects 2.42% of light', 'Critical angle is 24.2 degrees'], 0, 'Refractive index n = c/v, the ratio of speed of light in vacuum to speed in the medium.', 'Light Reflection and Refraction'),
  ],
  'cbse-class-10-science-electricity': [
    q('Electric current is defined as:', ['Charge x time', 'Charge / time', 'Voltage / charge', 'Resistance x time'], 1, 'Current I = Q/t, charge flowing per unit time, measured in ampere.', 'Electricity'),
    q('Joule heating in a resistor is given by:', ['H = V / R', 'H = I squared R t', 'H = I R / t', 'H = V squared t / I'], 1, 'Heat produced H = I squared R t (Joule law of heating).', 'Electricity'),
  ],
  'cbse-class-10-science-life-processes': [
    q('The functional unit of the human kidney is the:', ['Neuron', 'Nephron', 'Alveolus', 'Villus'], 1, 'Nephrons filter blood and form urine in the kidney.', 'Life Processes'),
    q('In plants, phloem transports:', ['Water upward only', 'Food from leaves to other parts', 'Oxygen to roots', 'Minerals from soil'], 1, 'Phloem translocates prepared food from leaves to growing and storage parts.', 'Life Processes'),
  ],
  'cbse-class-10-science-chemical-reactions': [
    q('When iron nails are kept in copper sulphate solution, the solution turns:', ['Blue to green', 'Green to blue', 'Colourless', 'Red'], 0, 'Iron displaces copper: Fe + CuSO4 -> FeSO4 (green) + Cu. A displacement reaction.', 'Chemical Reactions and Equations'),
    q('Burning of magnesium ribbon in air is an example of:', ['Decomposition reaction', 'Combination reaction', 'Displacement reaction', 'Double displacement reaction'], 1, '2Mg + O2 -> 2MgO: two substances combine to form one product.', 'Chemical Reactions and Equations'),
  ],
  'cbse-class-12-physics-current-electricity': [
    q('Drift velocity of electrons in a conductor increases when:', ['Electric field increases', 'Temperature rises sharply', 'Length increases at same voltage', 'Cross-section increases at same current density'], 0, 'Drift velocity is proportional to the applied electric field.', 'Current Electricity'),
    q('A potentiometer is preferred over a voltmeter for measuring EMF because:', ['It is cheaper', 'At balance it draws no current from the cell', 'It has lower resistance', 'It measures current also'], 1, 'At null point no current flows through the cell, so EMF is measured accurately.', 'Current Electricity'),
  ],
  'cbse-class-12-chemistry-electrochemistry': [
    q('In a galvanic cell, the cathode is the electrode where:', ['Oxidation occurs', 'Reduction occurs', 'Electrons are produced', 'Salt bridge dissolves'], 1, 'Reduction always occurs at the cathode; oxidation at the anode.', 'Electrochemistry'),
    q('Molar conductivity of a strong electrolyte on dilution:', ['Decreases sharply', 'Increases slightly', 'Becomes zero', 'Stays exactly constant'], 1, 'Molar conductivity increases on dilution, slightly for strong electrolytes.', 'Electrochemistry'),
  ],
  'cbse-class-12-biology-molecular-basis-of-inheritance': [
    q('The process of copying DNA into mRNA is called:', ['Replication', 'Transcription', 'Translation', 'Transformation'], 1, 'Transcription synthesises mRNA from a DNA template.', 'Molecular Basis of Inheritance'),
    q('In the genetic code, how many nucleotides form one codon?', ['One', 'Two', 'Three', 'Four'], 2, 'A codon is a triplet of three nucleotides coding for one amino acid.', 'Molecular Basis of Inheritance'),
  ],
  'cbse-class-10-english-grammar-reported-speech': [
    q('Direct: She said, "I will come tomorrow." Reported:', ['She said that she would come the next day.', 'She said that she will come tomorrow.', 'She said she comes tomorrow.', 'She told that she would come tomorrow.'], 0, 'Will changes to would and tomorrow to the next day in reported speech.', 'Grammar Reported Speech and Error Correction'),
    q('Choose the correct sentence:', ['Each of the students have a book.', 'Each of the students has a book.', 'Each of the student have a book.', 'Each students has a book.'], 1, 'Each is singular, so it takes the singular verb has.', 'Grammar Reported Speech and Error Correction'),
  ],
  'cbse-class-12-english-writing-skills-notice-invitation': [
    q('A formal invitation usually does NOT include:', ['Name of the host', 'Date, time and venue', 'RSVP contact', 'Personal slang and jokes'], 3, 'Formal invitations use formal third-person language with host, event, date, venue and RSVP.', 'Writing Skills Notice and Invitation'),
    q('In a notice, the issuing authority is written:', ['At the top in bold', 'At the end with designation', 'In the middle paragraph', 'It is never written'], 1, 'A notice ends with the name/designation of the issuing authority.', 'Writing Skills Notice and Invitation'),
  ],
  'cbse-class-10-social-science-nationalism-in-india': [
    q('The Jallianwala Bagh massacre took place in:', ['1919', '1920', '1930', '1942'], 0, 'Jallianwala Bagh massacre happened on 13 April 1919 in Amritsar.', 'Nationalism in India'),
    q('The Civil Disobedience Movement began with:', ['Chauri Chaura incident', 'Salt March to Dandi', 'Quit India resolution', 'Khilafat protest'], 1, 'Gandhiji began Civil Disobedience with the Salt March to Dandi in 1930.', 'Nationalism in India'),
  ],
  'cbse-class-10-social-science-sectors-of-economy': [
    q('Farming, fishing and mining belong to which sector?', ['Primary sector', 'Secondary sector', 'Tertiary sector', 'Quaternary sector'], 0, 'Activities using natural resources directly form the primary sector.', 'Sectors of the Indian Economy'),
    q('Underemployment in agriculture mainly means:', ['Workers have no work at all', 'More workers than needed, each working less than full capacity', 'Workers are paid very high wages', 'Only machines are used'], 1, 'Disguised unemployment/underemployment: extra workers add little or nothing to output.', 'Sectors of the Indian Economy'),
  ],
  'cbse-class-8-maths-algebraic-identities': [
    q('(a - b) squared equals:', ['a squared - 2ab + b squared', 'a squared + 2ab + b squared', 'a squared - b squared', 'a squared + b squared'], 0, 'Identity: (a - b) squared = a squared - 2ab + b squared.', 'Algebraic Identities'),
    q('Using identity, 102 squared equals:', ['10404', '10204', '10004', '10400'], 0, '(100 + 2) squared = 10000 + 400 + 4 = 10404.', 'Algebraic Identities'),
  ],
};

// Topic match phrases per board slug (teacher may type a shorter name).
const MATCH = {
  'cbse-class-12-physical-education-training-in-sports': ['training in sports', 'sports training', 'training methods'],
  'cbse-class-12-physical-education-physiology-and-injuries': ['physiology', 'injuries in sports', 'sports injuries'],
  'cbse-class-12-physical-education-biomechanics': ['biomechanics'],
  'cbse-class-12-physical-education-test-and-measurement': ['test and measurement', 'measurement in sports', 'fitness test'],
  'cbse-class-10-maths-trigonometry': ['trigonometry', 'heights and distances'],
  'cbse-class-10-maths-quadratic-equations': ['quadratic'],
  'cbse-class-12-maths-integrals-and-area': ['integral', 'area under'],
  'cbse-class-12-maths-probability-bayes-theorem': ['probability', 'bayes'],
  'cbse-class-10-science-light-reflection-refraction': ['light', 'reflection and refraction', 'lens', 'mirror', 'optics'],
  'cbse-class-10-science-electricity': ['electricity', 'electric current', 'ohm'],
  'cbse-class-10-science-life-processes': ['life processes', 'nutrition in plants', 'respiration', 'digestion', 'excretion'],
  'cbse-class-10-science-chemical-reactions': ['chemical reaction', 'chemical equation', 'redox', 'rusting'],
  'cbse-class-12-physics-current-electricity': ['current electricity', 'electricity', 'kirchhoff', 'wheatstone', 'drift velocity'],
  'cbse-class-12-chemistry-electrochemistry': ['electrochemistry', 'galvanic', 'electrolytic', 'faraday'],
  'cbse-class-12-biology-molecular-basis-of-inheritance': ['molecular basis', 'inheritance', 'dna replication', 'genetic code'],
  'cbse-class-10-english-grammar-reported-speech': ['reported speech', 'direct and indirect', 'error correction', 'grammar'],
  'cbse-class-12-english-writing-skills-notice-invitation': ['notice', 'invitation', 'writing skills'],
  'cbse-class-10-social-science-nationalism-in-india': ['nationalism in india', 'nationalism', 'freedom struggle', 'gandhi'],
  'cbse-class-10-social-science-sectors-of-economy': ['sectors of the indian economy', 'sectors of economy', 'sectors', 'gdp'],
  'cbse-class-8-maths-algebraic-identities': ['algebraic identities', 'algebraic identity', 'identities'],
};

const boardBanks = BOARD_TOPICS.map(t => ({
  id: t.slug,
  classLevel: t.classLevel,
  subject: t.subject,
  title: t.topic,
  match: MATCH[t.slug] || [normalizeText(t.topic)],
  questions: [
    ...t.questions.map(x => q(x.q, x.options, x.answer, x.why, t.topic)),
    ...(EXTRA[t.slug] || []),
  ],
}));

// PE units beyond the 4 board topics (Class 12), from topicLock PE_BANKS.
const peExtraBanks = PE_BANKS
  .filter(b => !boardBanks.some(x => x.title.toLowerCase().startsWith(b.title.split(' and ')[0].toLowerCase()) && x.subject === 'Physical Education' && b.match.some(m => x.match.includes(m))))
  .map(b => ({
    id: `pe-${b.id}`, classLevel: '12', subject: 'Physical Education',
    title: b.title, match: b.match, questions: b.questions,
  }));

// Additional subject banks so every classroom subject has a matched set.
const extraSubjectBanks = [
  {
    id: 'hindi-vyakaran-10', classLevel: '10', subject: 'Hindi', title: 'Hindi Vyakaran',
    match: ['vyakaran', 'sandhi', 'samas', 'muhavara', 'hindi grammar'],
    questions: [
      q('Sandhi ka arth hai:', ['Do shabdon ka mel', 'Shabd ka vilom', 'Vakya ka ant', 'Kriya ka roop'], 0, 'Sandhi mein do varnon/shabdon ke mel se naya roop banta hai, jaise vidya + alaya = vidyalaya.', 'Hindi Vyakaran'),
      q('"Vidyalaya" shabd mein kaun si sandhi hai?', ['Swar sandhi', 'Vyanjan sandhi', 'Visarg sandhi', 'Koi sandhi nahi'], 0, 'Vidya + alaya mein a + a = aa, yah deergh swar sandhi hai.', 'Hindi Vyakaran'),
      q('Samas mein "Rajputra" ka vigrah hai:', ['Raj ka putra', 'Raj aur putra', 'Putra ka raj', 'Rajput ka ra'], 0, 'Rajputra = raj ka putra, tatpurush samas.', 'Hindi Vyakaran'),
      q('Muhavara "aankhon ka tara" ka arth hai:', ['Bahut priya vyakti', 'Aankh ki bimari', 'Door ka sitara', 'Gussa hona'], 0, 'Aankhon ka tara matlab bahut hi priya vyakti.', 'Hindi Vyakaran'),
      q('Sangya ke kitne mukhya bhed maane jate hain?', ['Do', 'Teen', 'Chaar', 'Paanch'], 1, 'Sangya ke teen mukhya bhed: vyaktivachak, jativachak aur bhavvachak.', 'Hindi Vyakaran'),
    ],
  },
  {
    id: 'accountancy-partnership-12', classLevel: '12', subject: 'Accountancy', title: 'Partnership Fundamentals',
    match: ['partnership', 'profit sharing', 'goodwill'],
    questions: [
      q('In the absence of a partnership deed, profits are shared:', ['In capital ratio', 'Equally', 'In time ratio', 'By seniority'], 1, 'Indian Partnership Act: without a deed, profits/losses are shared equally.', 'Partnership Fundamentals'),
      q('Interest on capital is allowed to partners when:', ['Always', 'Provided in the partnership deed', 'Never', 'Only in loss'], 1, 'Interest on capital is an appropriation, allowed only if the deed provides for it.', 'Partnership Fundamentals'),
      q('Goodwill of a firm is:', ['A current asset', 'An intangible asset', 'A fictitious asset only', 'A liability'], 1, 'Goodwill is an intangible asset representing reputation and earning capacity.', 'Partnership Fundamentals'),
      q('Profit and Loss Appropriation Account is prepared to show:', ['Gross profit', 'Distribution of net profit among partners', 'Cash balance', 'Closing stock'], 1, 'It appropriates net profit: interest on capital, salary, commission, share of profit.', 'Partnership Fundamentals'),
      q('Fixed capital accounts of partners:', ['Change with every transaction', 'Remain unchanged except additional capital/withdrawal of capital', 'Include drawings', 'Include share of profit'], 1, 'Under fixed capital method, all adjustments go to current accounts.', 'Partnership Fundamentals'),
    ],
  },
  {
    id: 'business-management-12', classLevel: '12', subject: 'Business Studies', title: 'Principles and Functions of Management',
    match: ['principles of management', 'functions of management', 'fayol', 'taylor', 'planning', 'organising', 'staffing'],
    questions: [
      q('Who is known as the father of general management?', ['F.W. Taylor', 'Henri Fayol', 'Peter Drucker', 'Elton Mayo'], 1, 'Henri Fayol gave 14 principles of management and is called father of general management.', 'Principles and Functions of Management'),
      q('Unity of command means:', ['One boss for each subordinate', 'One plan for whole organisation', 'One department only', 'Equal salary for all'], 0, 'Each subordinate should receive orders from only one superior.', 'Principles and Functions of Management'),
      q('Planning is deciding in advance:', ['What to do and how to do it', 'Only who will work', 'Past results', 'Salary structure only'], 0, 'Planning bridges the gap between where we are and where we want to go.', 'Principles and Functions of Management'),
      q('Staffing function is concerned with:', ['Buying machines', 'Putting the right person on the right job', 'Selling products', 'Fixing prices'], 1, 'Staffing fills positions with suitable people through recruitment, selection and training.', 'Principles and Functions of Management'),
      q('Scientific management was propounded by:', ['Henri Fayol', 'F.W. Taylor', 'Abraham Maslow', 'Henry Ford'], 1, 'F.W. Taylor is the father of scientific management.', 'Principles and Functions of Management'),
    ],
  },
  {
    id: 'economics-national-income-12', classLevel: '12', subject: 'Economics', title: 'National Income and Related Aggregates',
    match: ['national income', 'gdp', 'gnp', 'multiplier', 'macroeconomics'],
    questions: [
      q('GDP at market price equals:', ['Value of final goods and services produced within domestic territory', 'Only government income', 'Exports minus imports', 'National income plus depreciation only'], 0, 'GDP is the market value of final goods and services produced within a country in a year.', 'National Income and Related Aggregates'),
      q('GNP differs from GDP by:', ['Depreciation', 'Net factor income from abroad', 'Indirect taxes', 'Subsidies'], 1, 'GNP = GDP + net factor income from abroad.', 'National Income and Related Aggregates'),
      q('Double counting in national income is avoided by counting:', ['All intermediate goods', 'Only final goods or value added', 'Only raw materials', 'Only services'], 1, 'Value-added method counts value added at each stage, avoiding double counting.', 'National Income and Related Aggregates'),
      q('The investment multiplier depends directly on:', ['Marginal propensity to consume', 'Tax rate only', 'Imports only', 'Population'], 0, 'Multiplier k = 1/(1-MPC); higher MPC means a larger multiplier.', 'National Income and Related Aggregates'),
      q('Real GDP is measured at:', ['Current prices', 'Base year prices', 'Market prices of next year', 'Factor cost only'], 1, 'Real GDP uses constant base-year prices to remove price-change effects.', 'National Income and Related Aggregates'),
    ],
  },
  {
    id: 'computer-python-12', classLevel: '12', subject: 'Computer Science', title: 'Python Programming',
    match: ['python', 'programming in python', 'data structures'],
    questions: [
      q('In Python, which data type is immutable?', ['List', 'Dictionary', 'Tuple', 'Set'], 2, 'Tuples are immutable; lists, dictionaries and sets can be changed after creation.', 'Python Programming'),
      q('What does len([10, 20, 30]) return in Python?', ['2', '3', '60', 'Error'], 1, 'len() returns the number of items in the list, here 3.', 'Python Programming'),
      q('Which keyword defines a function in Python?', ['func', 'def', 'function', 'lambda only'], 1, 'Functions are defined with the def keyword.', 'Python Programming'),
      q('In Python, a dictionary stores data as:', ['Only values', 'Key-value pairs', 'Only keys', 'Ordered pairs of lists only'], 1, 'Dictionaries map keys to values, e.g. {"name": "Asha"}.', 'Python Programming'),
      q('Which loop is best when the number of iterations is known in advance?', ['while loop', 'for loop', 'Infinite loop', 'No loop'], 1, 'A for loop iterates over a known sequence/range.', 'Python Programming'),
    ],
  },
  {
    id: 'english-plot-structure', classLevel: null, subject: 'English', title: 'Plot Structure and Narrative',
    match: ['plot structure', 'narrative structure', 'story structure', 'freytag'],
    questions: [
      q('In classical narrative structure, which event disrupts the ordinary world and launches the central conflict?', ['The inciting incident', 'The denouement', 'The falling action', 'The epilogue'], 0, 'The inciting incident disturbs the status quo and pushes the protagonist into the main conflict.', 'Plot Structure and Narrative'),
      q('What defines the climax of a narrative arc?', ['Peak of tension where the protagonist faces the central conflict decisively', 'Opening paragraph introducing setting', 'A minor subplot resolving early', 'A childhood flashback'], 0, 'The climax is the highest tension and turning point of the main conflict.', 'Plot Structure and Narrative'),
      q('Effective foreshadowing strengthens a resolution by:', ['Planting early clues so the outcome feels earned', 'Announcing the ending in chapter one', 'Removing all questions', 'Replacing motivation with coincidence'], 0, 'Foreshadowing makes later twists surprising yet logically inevitable.', 'Plot Structure and Narrative'),
      q('In the three-act structure, Act II is mainly:', ['Setup', 'Confrontation with escalating obstacles', 'Resolution', 'Epilogue'], 1, 'Act II (Confrontation) raises stakes through complications and setbacks.', 'Plot Structure and Narrative'),
      q('The denouement is:', ['The opening scene', 'The final resolution of the plot', 'The midpoint reversal', 'The inciting incident'], 1, 'Denouement/resolution ties up the story after the climax.', 'Plot Structure and Narrative'),
    ],
  },
];

export const OFFLINE_BANKS = [...boardBanks, ...peExtraBanks, ...extraSubjectBanks];

const SUBJECT_ALIASES = {
  maths: 'mathematics', math: 'mathematics', mathematics: 'mathematics',
  'physical education': 'physical education', pe: 'physical education', sports: 'physical education',
  science: 'science', physics: 'physics', chemistry: 'chemistry', biology: 'biology',
  english: 'english', 'social science': 'social science', sst: 'social science',
  history: 'social science', geography: 'social science', civics: 'social science',
  hindi: 'hindi', accountancy: 'accountancy', accounts: 'accountancy',
  'business studies': 'business studies', business: 'business studies',
  economics: 'economics', 'computer science': 'computer science', computer: 'computer science',
  informatics: 'computer science',
};

export const normalizeSubject = (subject) =>
  SUBJECT_ALIASES[normalizeText(subject)] || normalizeText(subject);

// Science class 10 banks may serve a teacher who picks the sub-subject
// name (Physics/Chemistry/Biology) for the same class/topic, and vice
// versa only within Class 10 Science scope.
const subjectMatches = (bank, subject) => {
  const want = normalizeSubject(subject);
  const have = normalizeSubject(bank.subject);
  if (want === have) return true;
  if (bank.classLevel === '10' && have === 'science' && ['physics', 'chemistry', 'biology'].includes(want)) return true;
  return false;
};

const topicMatches = (bank, topic) => {
  const t = normalizeText(topic);
  return bank.match.some(m => t.includes(normalizeText(m)));
};

// Strict matched bank: class (when bank is class-specific) + subject +
// topic must all match. Returns null otherwise — caller blocks.
export function getOfflineBank({ classLevel = '', subject = '', topic = '' } = {}) {
  const cls = String(classLevel || '').replace(/[^0-9]/g, '');
  return OFFLINE_BANKS.find(b =>
    (!b.classLevel || !cls || b.classLevel === cls)
    && subjectMatches(b, subject)
    && topicMatches(b, topic)) || null;
}

// Any bank whose topic matches, regardless of class/subject — used to
// tell the teacher the correct class/subject instead of substituting.
export function findBankByTopic(topic) {
  return OFFLINE_BANKS.find(b => topicMatches(b, topic)) || null;
}
