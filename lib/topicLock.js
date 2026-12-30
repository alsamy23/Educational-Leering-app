// Topic-lock: questions must match the requested class + subject + topic.
// Never substitute an unrelated bank. If nothing matches, return null/[]
// so the caller can block publishing and ask the teacher to retry.

const STOP = new Set(['the','and','for','with','from','into','that','this','what','which','when','where','class','chapter','unit','topic','introduction','basics','basic','advanced','part','using','use','are','is','of','in','on','a','an','to','by','or','as','at','it','its','their','they','you','your','how','why','does','do','can','will','would','should','one','two','three','first','second','following','given','about','between','through','during','after','before','each','other','more','most','than','then','them','these','those','there','here','been','being','have','has','had','not','but','all','any','per','out','over','under','again','once','only','own','same','too','very','just']);

export const normalizeText = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

export const topicKeywords = (topic) =>
  [...new Set(normalizeText(topic).split(' ').filter(w => w.length > 2 && !STOP.has(w)))];

// Strong domain markers. A question carrying another domain's markers while
// carrying none of the requested domain's markers is off-topic, even if a
// tag was stamped with the requested topic name.
export const DOMAIN_MARKERS = {
  pe: ['tournament','fixture','fixtures','bye','byes','seeding','knockout','league','committee','sporting','sports','athlete','athletes','training','coach','coaching','physical education','muscle','cardiac','physiology','biomechanics','projectile','friction','lever','nutrition','yoga','asana','pranayama','motivation','aggression','personality','fitness','flexibility','endurance','sprint','plyometric','fartlek','periodisation','periodization','overload','sprain','ligament','injury','injuries','cramp','tissue','fatigue','rehabilitation','inclusion','paralympics','special olympics','menarche','osteoporosis','bmi','harvard step','newton','swimmer','stability','balance','centre of gravity','center of gravity','angle of projection','range of a projectile','gymnast','spikes','diet','nutrient','protein','carbohydrate','glycogen','hydration','anaemia','anemia','electrolyte','goal','anxiety','stress','children','women','disability','disabilities','special needs','lifestyle','spine','posture','menstrual','bone','scoliosis','motor development','growth'],
  light: ['lens','mirror','focal','refraction','reflection','refractive','magnification','convex','concave','optics','prism','dispersion','image formed','principal axis','optical centre','optical center'],
  maths: ['equation','quadratic','trigonometry','triangle','probability','integral','derivative','algebra','geometry','polynomial','arithmetic progression','coordinate','circle','theorem','sin ','cos ','tan '],
  chemistry: ['acid','base','reaction','molecule','atom','electron','oxidation','electrochemistry','organic','carbon compound','periodic','mole','solution','ph '],
  biology: ['cell','dna','gene','photosynthesis','respiration','organism','evolution','heredity','mendel','enzyme','chromosome'],
  english: ['grammar','verb','noun','adjective','reported speech','notice writing','invitation','poem','prose','comprehension','sentence'],
  social: ['nationalism','constitution','democracy','economy','sector','agriculture','industry','freedom struggle','parliament','map work'],
};

export const detectDomain = ({ subject = '', topic = '' } = {}) => {
  const s = normalizeText(subject);
  const t = normalizeText(topic);
  if (/physical education|sports|pe\b/.test(s)) return 'pe';
  if (PE_BANKS.some(b => b.match.some(m => t.includes(m)))) return 'pe';
  if (/light|reflect|refract|lens|mirror|optics/.test(t)) return 'light';
  if (/math/.test(s)) return 'maths';
  if (/chem/.test(s)) return 'chemistry';
  if (/biolog|botany|zoology/.test(s)) return 'biology';
  if (/english/.test(s)) return 'english';
  if (/social|history|geography|civics|political/.test(s)) return 'social';
  if (/physics|science/.test(s)) return 'light';
  return null;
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
  const keywords = topicKeywords(topic);
  const ownMarkers = domain ? DOMAIN_MARKERS[domain] || [] : [];
  const foreign = Object.entries(DOMAIN_MARKERS)
    .filter(([d]) => d !== domain)
    .flatMap(([, markers]) => markers);

  const relevant = [];
  const offTopicIndexes = [];
  list.forEach((q, i) => {
    const hay = questionHaystack(q);
    const keywordHits = keywords.filter(k => hay.includes(k)).length;
    const ownHits = ownMarkers.filter(m => hay.includes(m)).length;
    const foreignHits = foreign.filter(m => hay.includes(m)).length;
    // Relevant only with real content evidence: topic words or domain
    // markers in the question itself. Tags/inquiry prompts do not count.
    const ok = (keywordHits >= 1 || ownHits >= 1) && !(foreignHits >= 2 && ownHits === 0 && keywordHits === 0);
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
