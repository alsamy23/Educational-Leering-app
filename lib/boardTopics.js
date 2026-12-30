// Trending CBSE board-exam topics (Classes 6-12), chosen from current
// high-weightage / frequently searched chapters. Sample questions are
// original practice questions with verified answers - not copied board papers.
export const BOARD_TOPICS = [
  {
    slug: 'cbse-class-12-physical-education-training-in-sports',
    classLevel: '12', subject: 'Physical Education', topic: 'Training in Sports',
    title: 'CBSE Class 12 Physical Education Training in Sports - Timed Practice',
    guide: [
      'Strength: isometric (no movement), isotonic (movement), isokinetic (constant speed) - match the method to the example in case questions.',
      'Endurance methods: continuous training, interval training, fartlek (speed play). Speed methods: acceleration runs and pace runs.',
      'Circuit training develops overall fitness through stations; weight training develops strength.',
      'Case-study speed trick: underline the fitness component named in the case first, then pick the method that develops it.'
    ],
    questions: [
      { q: 'Which training method develops endurance through varying pace over natural terrain?', options: ['Fartlek training', 'Isometric training', 'Circuit training', 'Pace runs'], answer: 0, why: 'Fartlek means speed play - pace changes over natural terrain, building endurance.' },
      { q: 'Pushing against an immovable wall is an example of which strength training?', options: ['Isotonic', 'Isometric', 'Isokinetic', 'Interval'], answer: 1, why: 'Muscle contracts without visible movement in isometric exercise.' },
      { q: 'Acceleration runs are mainly used to develop which component?', options: ['Flexibility', 'Endurance', 'Speed', 'Coordination'], answer: 2, why: 'Acceleration runs build speed from a standing or slow start to maximum pace.' }
    ]
  },
  {
    slug: 'cbse-class-12-physical-education-physiology-and-injuries',
    classLevel: '12', subject: 'Physical Education', topic: 'Physiology and Injuries in Sports',
    title: 'CBSE Class 12 Physical Education Physiology and Injuries - Timed Practice',
    guide: [
      'Sprain = ligament injury; strain = muscle/tendon injury; contusion = bruise from a blow; abrasion = skin scrape.',
      'Short-term exercise effects: heart rate, stroke volume, cardiac output and blood flow increase.',
      'Long-term effects: increased vital capacity, stronger heart muscle, lower resting heart rate.',
      'Fast-twitch fibres suit speed/power events like 100 m; slow-twitch fibres suit endurance events.'
    ],
    questions: [
      { q: 'A sprain is an injury to which structure?', options: ['Muscle', 'Ligament', 'Bone', 'Skin'], answer: 1, why: 'A sprain overstretches or tears a ligament at a joint.' },
      { q: 'Which is a long-term effect of regular exercise on the heart?', options: ['Higher resting heart rate', 'Smaller heart muscle', 'Lower resting heart rate', 'Reduced stroke volume'], answer: 2, why: 'A trained heart pumps more per beat, so resting heart rate falls.' },
      { q: 'A 100 m sprinter benefits most from a high percentage of which fibres?', options: ['Slow-twitch', 'Fast-twitch', 'Cardiac', 'Smooth'], answer: 1, why: 'Fast-twitch fibres contract quickly for speed and power.' }
    ]
  },
  {
    slug: 'cbse-class-12-physical-education-biomechanics',
    classLevel: '12', subject: 'Physical Education', topic: 'Biomechanics and Sports',
    title: 'CBSE Class 12 Physical Education Biomechanics - Timed Practice',
    guide: [
      'Newton laws: inertia (1st), acceleration F = ma (2nd), action-reaction (3rd) - spikes and starting blocks are classic examples.',
      'Levers: Class I fulcrum in middle, Class II load in middle, Class III effort in middle (most body levers).',
      'Friction helps grip and stopping but opposes sliding motion; projectile motion depends on angle, speed and height of release.',
      'In case questions, name the law first, then link it to the sporting action in one line.'
    ],
    questions: [
      { q: 'A sprinter pushing back on the starting block and moving forward shows which law?', options: ['Law of inertia', 'Law of acceleration', 'Law of action and reaction', 'Law of gravitation'], answer: 2, why: 'Every action has an equal and opposite reaction - Newton third law.' },
      { q: 'In a Class III lever, which component is in the middle?', options: ['Fulcrum', 'Load', 'Effort', 'Resistance'], answer: 2, why: 'Class III: effort between fulcrum and load, as in a biceps curl.' },
      { q: 'Spikes on running shoes mainly increase which force?', options: ['Gravity', 'Friction', 'Buoyancy', 'Magnetism'], answer: 1, why: 'Spikes increase grip through friction with the track.' }
    ]
  },
  {
    slug: 'cbse-class-12-physical-education-test-and-measurement',
    classLevel: '12', subject: 'Physical Education', topic: 'Test and Measurement in Sports',
    title: 'CBSE Class 12 Physical Education Test and Measurement - Timed Practice',
    guide: [
      'BMI = weight (kg) / height (m) squared. Know the category ranges used in your textbook.',
      'Senior citizen fitness tests: chair stand (lower body strength), arm curl, chair sit-and-reach, back scratch, 8-foot up-and-go, 6-minute walk.',
      'Motor fitness tests: 50 m dash (speed), 600 m run/walk (endurance), sit-and-reach (flexibility), partial curl-ups (abdominal strength).',
      'Match-the-test questions: link each test to exactly one fitness component.'
    ],
    questions: [
      { q: 'BMI is calculated as:', options: ['Weight / height', 'Weight (kg) / height (m) squared', 'Height / weight squared', 'Weight x height'], answer: 1, why: 'BMI = mass in kg divided by height in metres squared.' },
      { q: 'The chair stand test for senior citizens measures:', options: ['Flexibility', 'Lower body strength', 'Agility', 'Aerobic endurance'], answer: 1, why: 'Repeated standing from a chair tests lower body strength.' },
      { q: 'Sit-and-reach test measures which component?', options: ['Speed', 'Strength', 'Flexibility', 'Balance'], answer: 2, why: 'Reaching forward measures flexibility of the lower back and hamstrings.' }
    ]
  },
  {
    slug: 'cbse-class-10-maths-trigonometry',
    classLevel: '10', subject: 'Mathematics', topic: 'Introduction to Trigonometry',
    title: 'CBSE Class 10 Maths Trigonometry Important Questions - Timed Practice',
    guide: [
      'Core ratios: sin = opposite/hypotenuse, cos = adjacent/hypotenuse, tan = opposite/adjacent.',
      'Identity anchor: sin squared A + cos squared A = 1. Derive the other two identities from it.',
      'Standard angles 0, 30, 45, 60, 90 degrees: memorise the sin/cos table, tan follows by division.',
      'Heights and distances: draw the triangle, mark angle of elevation/depression, then choose the ratio with the known side.'
    ],
    questions: [
      { q: 'If sin A = 3/5, what is cos A (A acute)?', options: ['4/5', '3/4', '5/3', '4/3'], answer: 0, why: 'cos squared = 1 - 9/25 = 16/25, so cos A = 4/5.' },
      { q: 'Value of tan 45 degrees is:', options: ['0', '1', 'Root 3', '1/Root 3'], answer: 1, why: 'At 45 degrees opposite and adjacent sides are equal, so tan = 1.' },
      { q: 'sin squared theta + cos squared theta equals:', options: ['0', '2', '1', 'tan theta'], answer: 2, why: 'This is the fundamental trigonometric identity.' }
    ]
  },
  {
    slug: 'cbse-class-10-maths-quadratic-equations',
    classLevel: '10', subject: 'Mathematics', topic: 'Quadratic Equations',
    title: 'CBSE Class 10 Maths Quadratic Equations Important Questions - Timed Practice',
    guide: [
      'Discriminant D = b squared - 4ac decides roots: D > 0 two distinct real, D = 0 equal real, D < 0 no real roots.',
      'Factorisation first for speed; quadratic formula x = [-b plus/minus root D] / 2a when factors are not obvious.',
      'Word problems: define x, form the equation, reject the root that breaks the real-life condition (negative length/time).',
      'Sum of roots = -b/a, product of roots = c/a - quick check before writing the final answer.'
    ],
    questions: [
      { q: 'Discriminant of x squared - 4x + 4 = 0 is:', options: ['16', '0', '-16', '8'], answer: 1, why: 'D = 16 - 16 = 0, so roots are equal.' },
      { q: 'Roots of x squared - 5x + 6 = 0 are:', options: ['2 and 3', '-2 and -3', '1 and 6', '-1 and -6'], answer: 0, why: '(x-2)(x-3) = 0 gives x = 2 or 3.' },
      { q: 'If D < 0, the quadratic equation has:', options: ['Two equal roots', 'Two distinct roots', 'No real roots', 'One root zero'], answer: 2, why: 'Negative discriminant means no real roots.' }
    ]
  },
  {
    slug: 'cbse-class-12-maths-integrals-and-area',
    classLevel: '12', subject: 'Mathematics', topic: 'Integrals and Area Under Curves',
    title: 'CBSE Class 12 Maths Integrals and Area Important Questions - Timed Practice',
    guide: [
      'Standard integrals first; then substitution, partial fractions, and integration by parts (ILATE order).',
      'Definite integral properties save time: split limits, odd/even functions, and f(a+b-x) property.',
      'Area under a curve: sketch, find intersection points, integrate top curve minus bottom curve between limits.',
      'Case-study speed: identify the region shape before integrating - many cases are circle/parabola plus line.'
    ],
    questions: [
      { q: 'Integral of cos x dx is:', options: ['-sin x + C', 'sin x + C', '-cos x + C', 'tan x + C'], answer: 1, why: 'Derivative of sin x is cos x.' },
      { q: 'Definite integral of an odd function from -a to a equals:', options: ['2a', 'a', '0', '1'], answer: 2, why: 'Odd function areas cancel over a symmetric interval.' },
      { q: 'Area between curve y = f(x) and x-axis from a to b (f positive) is:', options: ['f(b) - f(a)', 'Integral of f(x) dx from a to b', 'f(a) x f(b)', 'Derivative of f'], answer: 1, why: 'Area is the definite integral of the function over the interval.' }
    ]
  },
  {
    slug: 'cbse-class-12-maths-probability-bayes-theorem',
    classLevel: '12', subject: 'Mathematics', topic: 'Probability and Bayes Theorem',
    title: 'CBSE Class 12 Maths Probability Bayes Theorem - Timed Practice',
    guide: [
      'Conditional probability: P(A|B) = P(A and B) / P(B). Independent events: P(A and B) = P(A) x P(B).',
      'Total probability: split by every possible source (bag/machine) before applying Bayes theorem.',
      'Bayes questions: write prior, likelihood, then posterior - do not jump straight to the formula.',
      'Case studies: build a small table of sources and probabilities first; marks follow the table.'
    ],
    questions: [
      { q: 'If A and B are independent, P(A and B) equals:', options: ['P(A) + P(B)', 'P(A) x P(B)', 'P(A) / P(B)', '0'], answer: 1, why: 'Independence means joint probability is the product.' },
      { q: 'P(A|B) is defined as:', options: ['P(A and B) / P(B)', 'P(A) / P(B)', 'P(B) / P(A)', 'P(A) + P(B)'], answer: 0, why: 'Conditional probability divides joint by the given event.' },
      { q: 'Bayes theorem is mainly used to find:', options: ['Prior probability', 'Posterior probability given evidence', 'Sample space', 'Expected value only'], answer: 1, why: 'Bayes updates a prior using observed evidence.' }
    ]
  },
  {
    slug: 'cbse-class-10-science-light-reflection-refraction',
    classLevel: '10', subject: 'Science', topic: 'Light Reflection and Refraction',
    title: 'CBSE Class 10 Science Light Reflection Refraction - Timed Practice',
    guide: [
      'Mirror formula 1/f = 1/v + 1/u and magnification m = -v/u. Sign convention: distances against incident light are negative.',
      'Lens formula 1/f = 1/v - 1/u, magnification m = v/u, power P = 1/f in metres (dioptre).',
      'Convex mirror: virtual, erect, diminished - used as rear-view mirror. Concave mirror: torch, shaving, dentist.',
      'Ray diagrams: two rays decide the image - parallel ray through focus, ray through centre undeviated (lens).'
    ],
    questions: [
      { q: 'Which mirror is used as a rear-view mirror in vehicles?', options: ['Concave', 'Convex', 'Plane only', 'Cylindrical'], answer: 1, why: 'Convex mirror gives a wide field of view with erect diminished image.' },
      { q: 'Power of a lens of focal length 50 cm is:', options: ['+2 D', '+0.5 D', '-2 D', '+5 D'], answer: 0, why: 'P = 1/0.5 m = +2 dioptre for a converging lens.' },
      { q: 'Magnification of a plane mirror is:', options: ['0', '-1', '+1', '2'], answer: 2, why: 'Plane mirror image is same size and erect, so m = +1.' }
    ]
  },
  {
    slug: 'cbse-class-10-science-electricity',
    classLevel: '10', subject: 'Science', topic: 'Electricity',
    title: 'CBSE Class 10 Science Electricity Numericals - Timed Practice',
    guide: [
      'Ohm law V = IR. Resistance R = rho x length / area - longer wire, more resistance; thicker wire, less.',
      'Series: current same, resistances add. Parallel: voltage same, reciprocal resistances add.',
      'Power P = VI = I squared R = V squared / R. Energy in kWh = power (kW) x time (h).',
      'Numericals speed: write given values with units first, choose one formula, substitute once.'
    ],
    questions: [
      { q: 'A 12 V battery drives 3 A through a resistor. Resistance is:', options: ['36 ohm', '4 ohm', '0.25 ohm', '15 ohm'], answer: 1, why: 'R = V/I = 12/3 = 4 ohm.' },
      { q: 'Two 6 ohm resistors in parallel give equivalent resistance:', options: ['12 ohm', '6 ohm', '3 ohm', '36 ohm'], answer: 2, why: '1/R = 1/6 + 1/6 = 1/3, so R = 3 ohm.' },
      { q: 'SI unit of electric power is:', options: ['Joule', 'Watt', 'Volt', 'Ampere'], answer: 1, why: 'Power is measured in watts.' }
    ]
  },
  {
    slug: 'cbse-class-10-science-life-processes',
    classLevel: '10', subject: 'Science', topic: 'Life Processes',
    title: 'CBSE Class 10 Science Life Processes Important Questions - Timed Practice',
    guide: [
      'Nutrition: photosynthesis equation, stomata and guard cells, heterotrophic modes (holozoic, parasitic, saprotrophic).',
      'Respiration: aerobic vs anaerobic, alveoli gas exchange, breathing mechanism with diaphragm.',
      'Transportation: double circulation, xylem moves water up, phloem moves food both ways.',
      'Excretion: nephron filtration, urine formation steps, dialysis principle.'
    ],
    questions: [
      { q: 'Gas exchange in human lungs happens in the:', options: ['Bronchi', 'Alveoli', 'Trachea', 'Diaphragm'], answer: 1, why: 'Alveoli have thin walls and rich blood supply for exchange.' },
      { q: 'Which vessel carries oxygenated blood from lungs to heart?', options: ['Pulmonary artery', 'Pulmonary vein', 'Aorta', 'Vena cava'], answer: 1, why: 'Pulmonary vein returns oxygenated blood to the left atrium.' },
      { q: 'Xylem in plants transports:', options: ['Food to roots', 'Water and minerals upward', 'Oxygen to leaves', 'Hormones only'], answer: 1, why: 'Xylem carries water and minerals from roots to leaves.' }
    ]
  },
  {
    slug: 'cbse-class-10-science-chemical-reactions',
    classLevel: '10', subject: 'Science', topic: 'Chemical Reactions and Equations',
    title: 'CBSE Class 10 Science Chemical Reactions - Timed Practice',
    guide: [
      'Types: combination, decomposition, displacement, double displacement, oxidation-reduction (redox).',
      'Balance equations by hit-and-trial: metals first, then non-metals, hydrogen and oxygen last.',
      'Corrosion and rancidity are oxidation in daily life; prevention by painting, galvanisation, antioxidants.',
      'Identify reaction type from the pattern before writing products - saves case-study time.'
    ],
    questions: [
      { q: 'CaO + H2O -> Ca(OH)2 is which type of reaction?', options: ['Decomposition', 'Combination', 'Displacement', 'Double displacement'], answer: 1, why: 'Two reactants combine into one product.' },
      { q: 'Rusting of iron requires:', options: ['Only water', 'Only oxygen', 'Oxygen and moisture', 'Carbon dioxide'], answer: 2, why: 'Iron rusts in presence of both air/oxygen and moisture.' },
      { q: 'In a redox reaction, oxidation means:', options: ['Gain of oxygen or loss of hydrogen', 'Loss of oxygen', 'Gain of hydrogen only', 'No change'], answer: 0, why: 'Oxidation is gain of oxygen / loss of hydrogen (or loss of electrons).' }
    ]
  },
  {
    slug: 'cbse-class-12-physics-current-electricity',
    classLevel: '12', subject: 'Physics', topic: 'Current Electricity',
    title: 'CBSE Class 12 Physics Current Electricity - Timed Practice',
    guide: [
      'Drift velocity, mobility, resistivity and temperature dependence link microscopic to circuit questions.',
      'Kirchhoff laws: junction rule (charge conservation) and loop rule (energy conservation).',
      'Wheatstone bridge balanced condition P/Q = R/S; potentiometer compares emf and measures internal resistance.',
      'Cells in series/parallel: effective emf and internal resistance decide maximum current cases.'
    ],
    questions: [
      { q: 'Kirchhoff junction rule is based on conservation of:', options: ['Energy', 'Charge', 'Momentum', 'Mass'], answer: 1, why: 'Current entering a junction equals current leaving - charge conservation.' },
      { q: 'Wheatstone bridge is balanced when:', options: ['P/Q = R/S', 'P x Q = R x S', 'P + Q = R + S', 'P/Q = S/R'], answer: 0, why: 'Balanced condition is ratio equality P/Q = R/S.' },
      { q: 'SI unit of resistivity is:', options: ['Ohm', 'Ohm-metre', 'Siemens', 'Volt'], answer: 1, why: 'Resistivity is measured in ohm-metre.' }
    ]
  },
  {
    slug: 'cbse-class-12-chemistry-electrochemistry',
    classLevel: '12', subject: 'Chemistry', topic: 'Electrochemistry',
    title: 'CBSE Class 12 Chemistry Electrochemistry - Timed Practice',
    guide: [
      'Galvanic cell: anode oxidation (negative), cathode reduction (positive). Electrolytic cell reverses the signs.',
      'Nernst equation links cell potential to concentration; standard cell potential from electrode potentials.',
      'Faraday laws: mass deposited proportional to charge passed; one faraday = 96500 C per mole of electrons.',
      'Conductance: molar conductivity rises on dilution for weak electrolytes strongly, strong electrolytes slightly.'
    ],
    questions: [
      { q: 'In a galvanic cell, oxidation occurs at the:', options: ['Cathode', 'Anode', 'Salt bridge', 'Electrolyte'], answer: 1, why: 'Anode is the oxidation electrode in every electrochemical cell.' },
      { q: 'One faraday of charge equals approximately:', options: ['965 C', '9650 C', '96500 C', '1 C'], answer: 2, why: 'Charge on one mole of electrons is about 96500 coulombs.' },
      { q: 'Standard hydrogen electrode potential is taken as:', options: ['1.00 V', '0.00 V', '-1.00 V', '0.76 V'], answer: 1, why: 'SHE is the reference at exactly zero volts.' }
    ]
  },
  {
    slug: 'cbse-class-12-biology-molecular-basis-of-inheritance',
    classLevel: '12', subject: 'Biology', topic: 'Molecular Basis of Inheritance',
    title: 'CBSE Class 12 Biology Molecular Basis of Inheritance - Timed Practice',
    guide: [
      'DNA double helix, complementary base pairing A-T and G-C, antiparallel strands.',
      'Replication is semiconservative; transcription makes mRNA, translation builds protein at ribosome.',
      'Genetic code: triplet, degenerate, start codon AUG, stop codons UAA/UAG/UGA.',
      'Lac operon and DNA fingerprinting are favourite case-study and diagram topics.'
    ],
    questions: [
      { q: 'Start codon in mRNA is:', options: ['UAA', 'AUG', 'UGA', 'GGG'], answer: 1, why: 'AUG codes methionine and starts translation.' },
      { q: 'DNA replication is described as:', options: ['Conservative', 'Semiconservative', 'Dispersive only', 'Random'], answer: 1, why: 'Each new DNA keeps one old strand and one new strand.' },
      { q: 'In DNA, adenine pairs with:', options: ['Guanine', 'Cytosine', 'Thymine', 'Uracil'], answer: 2, why: 'A-T pairing with two hydrogen bonds.' }
    ]
  },
  {
    slug: 'cbse-class-10-english-grammar-reported-speech',
    classLevel: '10', subject: 'English', topic: 'Grammar Reported Speech and Error Correction',
    title: 'CBSE Class 10 English Grammar Reported Speech - Timed Practice',
    guide: [
      'Reported speech: tense shifts back (present to past), pronouns and time words change (today to that day).',
      'Questions in reported speech use if/whether or question word, with statement word order.',
      'Error correction: check subject-verb agreement, tense consistency, articles and prepositions first.',
      'Gap filling speed: read the full sentence, decide part of speech needed, then choose the option.'
    ],
    questions: [
      { q: 'Direct: He said, "I am busy today." Reported:', options: ['He said that he was busy that day.', 'He said that he is busy today.', 'He said he busy that day.', 'He told busy today.'], answer: 0, why: 'Tense shifts to past and today becomes that day.' },
      { q: 'Choose correct: Neither of the boys ___ present.', options: ['were', 'was', 'are', 'have'], answer: 1, why: 'Neither is singular, so was is correct.' },
      { q: 'Reported question: She asked, "Are you ready?" -> She asked ___ ready.', options: ['if I was', 'that I am', 'whether was I', 'if was I'], answer: 0, why: 'Yes/no questions use if/whether with statement order.' }
    ]
  },
  {
    slug: 'cbse-class-12-english-writing-skills-notice-invitation',
    classLevel: '12', subject: 'English', topic: 'Writing Skills Notice and Invitation',
    title: 'CBSE Class 12 English Writing Skills Notice Invitation - Timed Practice',
    guide: [
      'Notice format: organisation name, NOTICE, date, heading, body with what/when/where/contact, name and designation.',
      'Invitation: formal cards keep third person, no full stops in address lines as per format taught; informal replies use first person.',
      'Word limit discipline: plan 5 content points in 30 seconds, write once, do not rewrite.',
      'Marks are for format + content + expression - format errors are the fastest marks to lose.'
    ],
    questions: [
      { q: 'A notice must always include:', options: ['Only the heading', 'Date, heading, details and issuing authority', 'A salutation like Dear Sir', 'Yours faithfully'], answer: 1, why: 'Notice format needs date, heading, event details and issuer.' },
      { q: 'Formal invitation is written in:', options: ['First person', 'Third person', 'Second person only', 'Passive only'], answer: 1, why: 'Formal invitations use third person.' },
      { q: 'Best first step in a 50-word notice is:', options: ['Write full sentences immediately', 'List what, when, where, whom to contact', 'Decorate the border', 'Copy the question'], answer: 1, why: 'Planning content points first saves writing time.' }
    ]
  },
  {
    slug: 'cbse-class-10-social-science-nationalism-in-india',
    classLevel: '10', subject: 'Social Science', topic: 'Nationalism in India',
    title: 'CBSE Class 10 Social Science Nationalism in India - Timed Practice',
    guide: [
      'Timeline anchor: Rowlatt Act 1919, Jallianwala Bagh, Non-Cooperation 1920-22, Salt March 1930, Civil Disobedience, Quit India 1942.',
      'Movements compared: Non-Cooperation (withdraw cooperation) vs Civil Disobedience (break laws like salt law).',
      'Different groups joined for different reasons: peasants, workers, business classes, women.',
      'Map work and source-based questions repeat from this chapter - practise locating Dandi, Chauri Chaura, Jallianwala Bagh.'
    ],
    questions: [
      { q: 'Salt March to Dandi was led by Gandhiji in:', options: ['1919', '1922', '1930', '1942'], answer: 2, why: 'The Dandi March began in March 1930 against the salt law.' },
      { q: 'Non-Cooperation Movement was withdrawn after which incident?', options: ['Jallianwala Bagh', 'Chauri Chaura', 'Quit India', 'Simon Commission'], answer: 1, why: 'Violence at Chauri Chaura in 1922 led to withdrawal.' },
      { q: 'Rowlatt Act allowed detention of political prisoners:', options: ['With trial', 'Without trial for two years', 'For one day', 'Only with court order'], answer: 1, why: 'Rowlatt Act permitted detention without trial.' }
    ]
  },
  {
    slug: 'cbse-class-10-social-science-sectors-of-economy',
    classLevel: '10', subject: 'Social Science', topic: 'Sectors of the Indian Economy',
    title: 'CBSE Class 10 Social Science Sectors of Economy - Timed Practice',
    guide: [
      'Primary (agriculture), secondary (manufacturing), tertiary (services) - classify by activity, not by place.',
      'GDP is the value of all final goods and services produced within the country in a year.',
      'Organised vs unorganised sector: job security, fixed hours and benefits decide the category.',
      'Underemployment/disguised unemployment is common in agriculture - favourite case-study theme.'
    ],
    questions: [
      { q: 'Banking and transport belong to which sector?', options: ['Primary', 'Secondary', 'Tertiary', 'Quaternary only'], answer: 2, why: 'Services form the tertiary sector.' },
      { q: 'GDP counts the value of:', options: ['All intermediate goods', 'Final goods and services', 'Only exports', 'Only government services'], answer: 1, why: 'Only final goods/services avoid double counting.' },
      { q: 'Disguised unemployment is most common in:', options: ['IT sector', 'Agriculture', 'Banking', 'Mining offices'], answer: 1, why: 'More people work on farms than needed - disguised unemployment.' }
    ]
  },
  {
    slug: 'cbse-class-8-maths-algebraic-identities',
    classLevel: '8', subject: 'Mathematics', topic: 'Algebraic Identities',
    title: 'CBSE Class 8 Maths Algebraic Identities - Timed Practice',
    guide: [
      'Three anchors: (a+b) squared, (a-b) squared, and a squared - b squared = (a+b)(a-b).',
      'Use identities for fast mental squares: 102 squared = (100+2) squared.',
      'Factorisation by identity: spot difference of squares before trial methods.',
      'Speed check: expand carefully - the middle term 2ab is where most marks are lost.'
    ],
    questions: [
      { q: '(x + 3) squared equals:', options: ['x squared + 9', 'x squared + 6x + 9', 'x squared + 3x + 9', '2x + 6'], answer: 1, why: '(a+b) squared = a squared + 2ab + b squared.' },
      { q: '99 x 101 using identity equals:', options: ['9999', '9900', '10001', '9899'], answer: 0, why: '(100-1)(100+1) = 10000 - 1 = 9999.' },
      { q: 'a squared - b squared factorises as:', options: ['(a-b) squared', '(a+b)(a-b)', '(a+b) squared', 'a(a-b)'], answer: 1, why: 'Difference of squares identity.' }
    ]
  }
];
