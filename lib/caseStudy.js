// Case-Study Speed Mode data + scoring logic.
// Each set mirrors the CBSE 4-mark case-study pattern: one stimulus,
// four 1-mark sub-parts. Original practice cases based on syllabus topics -
// not copied board questions, never guaranteed to appear in any exam.
// Time budget: 90 seconds per mark including reading (6 minutes per case),
// faster than the roughly 1.5 min/mark paper pace so speed is trained.

export const CASE_BUDGET_SECONDS_PER_MARK = 90;
export const CASE_READING_TARGET_SECONDS = 75;

export const CASE_SETS = [
  {
    id: 'pe-training-sports',
    topicSlug: 'cbse-class-12-physical-education-training-in-sports',
    classLevel: '12', subject: 'Physical Education', topic: 'Training in Sports',
    title: 'Case: A sprinter and a marathon runner train differently',
    stimulus: 'Meera is a 100 m sprinter. Her coach gives her acceleration runs from a standing start and short pace runs at near-maximum speed. Arjun is preparing for a marathon. His coach plans long continuous runs, interval sessions with recovery jogs, and one fartlek session a week on hilly natural terrain where he changes pace freely. In the gym, both athletes also push against a fixed wall for 20 seconds without any visible movement to build strength for their events.',
    subparts: [
      { q: 'Meera acceleration runs mainly develop which component?', options: ['Endurance', 'Speed', 'Flexibility', 'Balance'], answer: 1, why: 'Acceleration runs build speed from a slow start to maximum pace.', tag: 'Speed methods' },
      { q: 'Arjun fartlek session on natural terrain mainly develops:', options: ['Explosive strength', 'Coordination only', 'Endurance', 'Reaction time'], answer: 2, why: 'Fartlek (speed play) with varying pace over natural terrain builds endurance.', tag: 'Endurance methods' },
      { q: 'Pushing against a fixed wall with no visible movement is:', options: ['Isotonic exercise', 'Isokinetic exercise', 'Isometric exercise', 'Interval training'], answer: 2, why: 'Muscle contracts without visible movement in isometric exercise.', tag: 'Strength types' },
      { q: 'Which method is best for Arjun to improve pace judgement over a long distance?', options: ['Pace runs', 'Weight training only', 'Circuit training only', 'Isometric holds'], answer: 0, why: 'Pace runs train running at a set race pace, key for distance events.', tag: 'Speed methods' }
    ]
  },
  {
    id: 'pe-physiology-injuries',
    topicSlug: 'cbse-class-12-physical-education-physiology-and-injuries',
    classLevel: '12', subject: 'Physical Education', topic: 'Physiology and Injuries in Sports',
    title: 'Case: Two injuries in one football match',
    stimulus: 'During a school football match, Rohan twists his ankle while landing and the joint swells within minutes. The physio says a ligament is overstretched. In the second half, Kabir feels a sharp pull at the back of his thigh while sprinting and cannot continue; the muscle fibres are damaged. After six months of regular training, both boys notice their resting heart rate has fallen and they can run longer without getting breathless. Their coach explains that a 100 m sprinter and a marathon runner also differ in the muscle fibre type that dominates their performance.',
    subparts: [
      { q: 'Rohan ankle injury to a ligament is called a:', options: ['Strain', 'Sprain', 'Contusion', 'Abrasion'], answer: 1, why: 'A sprain is a ligament injury at a joint.', tag: 'Injury types' },
      { q: 'Kabir thigh muscle injury is called a:', options: ['Sprain', 'Fracture', 'Strain', 'Dislocation'], answer: 2, why: 'A strain damages muscle or tendon fibres.', tag: 'Injury types' },
      { q: 'Lower resting heart rate after training is a:', options: ['Short-term effect of exercise', 'Long-term effect of exercise', 'Sign of injury', 'Effect of dehydration'], answer: 1, why: 'A stronger heart pumps more per beat, so resting heart rate falls with regular training.', tag: 'Exercise effects' },
      { q: 'A marathon runner benefits most from a high percentage of:', options: ['Fast-twitch fibres', 'Slow-twitch fibres', 'Cardiac fibres', 'Smooth fibres'], answer: 1, why: 'Slow-twitch fibres resist fatigue and suit endurance events.', tag: 'Muscle fibres' }
    ]
  },
  {
    id: 'pe-biomechanics',
    topicSlug: 'cbse-class-12-physical-education-biomechanics',
    classLevel: '12', subject: 'Physical Education', topic: 'Biomechanics and Sports',
    title: 'Case: Starting blocks, spikes and a biceps curl',
    stimulus: 'At the start of a 100 m race, Sana pushes hard backwards against the starting blocks and her body moves forward. She wears spiked shoes so her feet grip the track instead of slipping. In the gym later, she does biceps curls: the elbow acts as the fulcrum, the muscle applies effort between the elbow and the dumbbell in her hand. Her coach also reminds her that a heavier shot needs more force to accelerate it to the same speed as a lighter one.',
    subparts: [
      { q: 'Pushing back on the blocks and moving forward shows Newton:', options: ['First law (inertia)', 'Second law (F = ma)', 'Third law (action-reaction)', 'Law of gravitation'], answer: 2, why: 'Every action has an equal and opposite reaction.', tag: 'Newton laws' },
      { q: 'Spikes mainly increase which force?', options: ['Gravity', 'Friction', 'Buoyancy', 'Air resistance'], answer: 1, why: 'Spikes increase grip through friction with the track.', tag: 'Friction' },
      { q: 'The biceps curl, with effort between fulcrum and load, is a:', options: ['Class I lever', 'Class II lever', 'Class III lever', 'No lever'], answer: 2, why: 'Class III lever: effort in the middle, most body levers are Class III.', tag: 'Levers' },
      { q: 'More force needed to accelerate a heavier shot follows:', options: ['F = ma (second law)', 'Law of inertia only', 'Action-reaction only', 'Projectile motion'], answer: 0, why: 'For the same acceleration, force rises with mass: F = ma.', tag: 'Newton laws' }
    ]
  },
  {
    id: 'pe-test-measurement',
    topicSlug: 'cbse-class-12-physical-education-test-and-measurement',
    classLevel: '12', subject: 'Physical Education', topic: 'Test and Measurement in Sports',
    title: 'Case: Fitness testing day for students and grandparents',
    stimulus: 'On fitness testing day, Class 12 students record height and weight to calculate BMI. They run a 50 m dash, do a sit-and-reach test, and complete partial curl-ups. In the afternoon, the school invites grandparents for senior citizen fitness tests: they repeatedly stand up from a chair for 30 seconds, reach towards their toes while seated, and walk for six minutes. The teacher asks students to match every test to exactly one fitness component before recording results.',
    subparts: [
      { q: 'BMI is calculated as:', options: ['Weight / height', 'Weight (kg) / height (m) squared', 'Height / weight squared', 'Weight x height'], answer: 1, why: 'BMI = mass in kg divided by height in metres squared.', tag: 'BMI' },
      { q: 'The 50 m dash mainly measures:', options: ['Endurance', 'Flexibility', 'Speed', 'Balance'], answer: 2, why: 'Short sprint tests measure speed.', tag: 'Motor fitness tests' },
      { q: 'The chair stand test for senior citizens measures:', options: ['Lower body strength', 'Flexibility', 'Agility', 'Aerobic endurance'], answer: 0, why: 'Repeated standing from a chair tests lower body strength.', tag: 'Senior citizen tests' },
      { q: 'Sit-and-reach measures which component?', options: ['Speed', 'Strength', 'Flexibility', 'Coordination'], answer: 2, why: 'Reaching forward measures lower back and hamstring flexibility.', tag: 'Motor fitness tests' }
    ]
  },
  {
    id: 'maths-probability-bayes',
    topicSlug: 'cbse-class-12-maths-probability-bayes-theorem',
    classLevel: '12', subject: 'Mathematics', topic: 'Probability and Bayes Theorem',
    title: 'Case: Two bags, one red ball',
    stimulus: 'Bag A contains 3 red and 2 black balls. Bag B contains 1 red and 4 black balls. A student chooses one bag at random with equal probability and draws one ball. The ball drawn is red. The teacher asks the class to first split the problem by source bag, write the prior probability of each bag, the likelihood of red from each bag, and only then find the probability that the red ball came from Bag A.',
    subparts: [
      { q: 'Probability of choosing Bag A is:', options: ['1/5', '1/2', '3/5', '2/5'], answer: 1, why: 'Two equally likely bags, so prior P(A) = 1/2.', tag: 'Prior probability' },
      { q: 'P(red | Bag A) equals:', options: ['2/5', '1/5', '3/5', '3/10'], answer: 2, why: 'Bag A has 3 red out of 5 balls.', tag: 'Likelihood' },
      { q: 'P(red) overall equals:', options: ['2/5', '3/5', '1/2', '4/5'], answer: 0, why: 'P(red) = 1/2 x 3/5 + 1/2 x 1/5 = 4/10 = 2/5.', tag: 'Total probability' },
      { q: 'P(Bag A | red) equals:', options: ['1/4', '3/4', '3/5', '1/2'], answer: 1, why: 'Bayes: (1/2 x 3/5) / (2/5) = (3/10)/(4/10) = 3/4.', tag: 'Bayes theorem' }
    ]
  },
  {
    id: 'science-electricity',
    topicSlug: 'cbse-class-10-science-electricity',
    classLevel: '10', subject: 'Science', topic: 'Electricity',
    title: 'Case: A 12 V battery and two resistors',
    stimulus: 'A student connects a 12 V battery across a single 4 ohm resistor and measures the current. She then connects two 6 ohm resistors in parallel across the same battery and measures the total current. Her teacher asks her to also calculate the power consumed by the single 4 ohm resistor and to state what happens to resistance if the wire used is made longer and thinner.',
    subparts: [
      { q: 'Current through the single 4 ohm resistor is:', options: ['48 A', '3 A', '0.33 A', '16 A'], answer: 1, why: 'I = V/R = 12/4 = 3 A.', tag: 'Ohm law' },
      { q: 'Equivalent resistance of two 6 ohm resistors in parallel is:', options: ['12 ohm', '6 ohm', '3 ohm', '36 ohm'], answer: 2, why: '1/R = 1/6 + 1/6 = 1/3, so R = 3 ohm.', tag: 'Parallel combination' },
      { q: 'Power consumed by the 4 ohm resistor at 3 A is:', options: ['12 W', '36 W', '9 W', '48 W'], answer: 1, why: 'P = I squared R = 9 x 4 = 36 W (also V x I = 12 x 3).', tag: 'Electric power' },
      { q: 'A longer, thinner wire has:', options: ['Less resistance', 'More resistance', 'Same resistance', 'Zero resistance'], answer: 1, why: 'R = rho x length / area: longer and thinner both raise resistance.', tag: 'Resistance factors' }
    ]
  },
  {
    id: 'sst-sectors-economy',
    topicSlug: 'cbse-class-10-social-science-sectors-of-economy',
    classLevel: '10', subject: 'Social Science', topic: 'Sectors of the Indian Economy',
    title: 'Case: One family, three kinds of work',
    stimulus: 'In a village family, the father grows wheat on a small farm where five family members work, although the work really needs only three people. The mother works in a nearby flour mill that converts wheat into flour packets. Their daughter works in a bank in the town, with fixed working hours, a monthly salary and paid leave. An economist visiting the village calculates GDP and asks students to classify each person work by sector and by organised or unorganised work.',
    subparts: [
      { q: 'Growing wheat belongs to which sector?', options: ['Primary', 'Secondary', 'Tertiary', 'Quaternary'], answer: 0, why: 'Agriculture and natural-resource activities form the primary sector.', tag: 'Sector classification' },
      { q: 'The flour mill belongs to which sector?', options: ['Primary', 'Secondary', 'Tertiary', 'None of these'], answer: 1, why: 'Manufacturing/processing is the secondary sector.', tag: 'Sector classification' },
      { q: 'Five people doing work that needs three is an example of:', options: ['Seasonal unemployment only', 'Disguised unemployment', 'Full employment', 'Voluntary unemployment'], answer: 1, why: 'Extra workers add nothing to output - disguised unemployment, common in agriculture.', tag: 'Underemployment' },
      { q: 'The daughter bank job with fixed hours and paid leave is in the:', options: ['Unorganised sector', 'Organised sector', 'Primary sector', 'Informal sector'], answer: 1, why: 'Job security, fixed hours and benefits mark the organised sector.', tag: 'Organised sector' }
    ]
  },
  {
    id: 'science-light',
    topicSlug: 'cbse-class-10-science-light-reflection-refraction',
    classLevel: '10', subject: 'Science', topic: 'Light Reflection and Refraction',
    title: 'Case: Mirrors and a lens in daily life',
    stimulus: 'A bus driver uses a convex mirror to see traffic behind the bus. A dentist uses a concave mirror to see an enlarged image of a tooth. In the physics lab, a student uses a convex lens of focal length 50 cm and calculates its power. She also checks the image formed by a plane mirror and notes its size and orientation compared with the object.',
    subparts: [
      { q: 'Convex mirror is used as a rear-view mirror because it gives:', options: ['Magnified inverted image', 'Wide field of view, erect diminished image', 'Same-size image', 'No image'], answer: 1, why: 'Convex mirrors give erect, diminished images with a wide field of view.', tag: 'Mirror uses' },
      { q: 'Power of a convex lens of focal length 50 cm is:', options: ['+2 D', '+0.5 D', '-2 D', '+5 D'], answer: 0, why: 'P = 1/f(m) = 1/0.5 = +2 dioptre.', tag: 'Lens power' },
      { q: 'Magnification of a plane mirror is:', options: ['0', '-1', '+1', '2'], answer: 2, why: 'Plane mirror image is erect and same size, m = +1.', tag: 'Magnification' },
      { q: 'A concave mirror is used by a dentist because it can form:', options: ['Diminished erect image only', 'Magnified erect image when object is close', 'No image', 'Laterally inverted image only'], answer: 1, why: 'Object between pole and focus gives a magnified erect virtual image.', tag: 'Mirror uses' }
    ]
  },
  // --- Class 12 stream subjects (Daily Board expansion). topicSlug is ''
  // because these subjects have no Topic Page V2 page yet; the UI links
  // them to their Daily Board 20 set instead of a topic page.
  {
    id: 'accountancy-admission-goodwill',
    topicSlug: '',
    classLevel: '12', subject: 'Accountancy', topic: 'Admission of a Partner and Goodwill',
    title: 'Case: A new partner joins a firm',
    stimulus: 'A and B share profits in the ratio 3:2. They admit C for a 1/5 share in future profits. The new profit sharing ratio is agreed as 2:2:1. C brings Rs 2,00,000 as capital and Rs 40,000 in cash as premium for goodwill. The accountant must first find who sacrificed, then share the premium, and also state the total goodwill of the firm implied by C premium.',
    subparts: [
      { q: 'Who sacrifices for C admission?', options: ['Only A', 'Only B', 'Both A and B equally', 'Neither A nor B'], answer: 0, why: 'A falls from 3/5 to 2/5 (sacrifice 1/5); B stays at 2/5, so only A sacrifices.', tag: 'Sacrificing ratio' },
      { q: 'C premium of Rs 40,000 is credited to:', options: ['A and B in 3:2', 'Only A', 'Only B', 'C capital account'], answer: 1, why: 'Premium compensates sacrificing partners; only A sacrificed.', tag: 'Premium for goodwill' },
      { q: 'Total goodwill of the firm implied is:', options: ['Rs 40,000', 'Rs 80,000', 'Rs 2,00,000', 'Rs 1,00,000'], answer: 2, why: 'Rs 40,000 is for 1/5 share, so total goodwill = 40,000 x 5 = Rs 2,00,000.', tag: 'Goodwill valuation' },
      { q: 'Entry for premium brought in cash is:', options: ['Bank Dr To C Capital', 'Bank Dr To Premium for Goodwill, then Premium Dr To A Capital', 'Goodwill Dr To Bank', 'A Capital Dr To Bank'], answer: 1, why: 'Cash premium is received, then transferred to the sacrificing partner A.', tag: 'Journal entry' }
    ]
  },
  {
    id: 'business-studies-delegation',
    topicSlug: '',
    classLevel: '12', subject: 'Business Studies', topic: 'Organising - Delegation of Authority',
    title: 'Case: A manager shares work but keeps accountability',
    stimulus: 'A sales manager must launch a product in three cities. She assigns the launch task to her subordinate, gives him the right to approve expenses up to Rs 50,000 and to instruct the sales team, and holds him answerable for completing the launch on time. When her own boss asks about progress, she accepts that she remains answerable for the result even though the work was delegated.',
    subparts: [
      { q: 'The concept described in the case is:', options: ['Decentralisation', 'Delegation of authority', 'Span of management', 'Informal organisation'], answer: 1, why: 'Assigning task with authority and responsibility to a subordinate is delegation.', tag: 'Delegation concept' },
      { q: 'Right to approve expenses up to Rs 50,000 is:', options: ['Responsibility', 'Accountability', 'Authority', 'Coordination'], answer: 2, why: 'Authority is the right to give orders and use resources.', tag: 'Authority' },
      { q: 'Subordinate obligation to complete the launch on time is:', options: ['Authority', 'Responsibility', 'Accountability', 'Leadership'], answer: 1, why: 'Responsibility is the obligation to perform the assigned task.', tag: 'Responsibility' },
      { q: 'Manager remaining answerable to her boss shows that:', options: ['Authority cannot be delegated', 'Responsibility cannot be delegated', 'Accountability cannot be delegated', 'Delegation has failed'], answer: 2, why: 'Accountability stays with the manager who delegated the work.', tag: 'Accountability' }
    ]
  },
  {
    id: 'economics-multiplier',
    topicSlug: '',
    classLevel: '12', subject: 'Economics', topic: 'Income Determination and Multiplier',
    title: 'Case: Road spending raises income in rounds',
    stimulus: 'The government spends Rs 500 crore building rural roads. Workers who receive this income spend 80 percent of it on goods and services. Shopkeepers and producers who receive that spending again spend 80 percent, and the process continues in rounds. An economist asks students to find the marginal propensity to consume, the multiplier, the total rise in income, and one leakage that can reduce the effect.',
    subparts: [
      { q: 'Marginal propensity to consume (MPC) in the case is:', options: ['0.2', '0.5', '0.8', '1.0'], answer: 2, why: 'Workers spend 80 percent of extra income, so MPC = 0.8.', tag: 'MPC' },
      { q: 'Value of the investment multiplier is:', options: ['2', '4', '5', '8'], answer: 2, why: 'Multiplier = 1 / (1 - MPC) = 1 / 0.2 = 5.', tag: 'Multiplier value' },
      { q: 'Total rise in income will be:', options: ['Rs 500 crore', 'Rs 1,000 crore', 'Rs 2,500 crore', 'Rs 4,000 crore'], answer: 2, why: 'Rs 500 crore x multiplier 5 = Rs 2,500 crore.', tag: 'Income generation' },
      { q: 'Which is a leakage from the income stream?', options: ['Consumption spending', 'Saving and taxes', 'Government spending', 'Investment'], answer: 1, why: 'Saving, taxes and imports leak spending out and reduce the multiplier.', tag: 'Leakages' }
    ]
  },
  {
    id: 'marketing-mix',
    topicSlug: '',
    classLevel: '12', subject: 'Marketing', topic: 'Marketing Mix - Product Price Place Promotion',
    title: 'Case: An electric scooter launch',
    stimulus: 'A company launches an electric scooter with long battery range and a removable battery. It is priced with easy monthly instalments so young buyers can afford it. Customers can book online and take delivery from company stores in major cities. To create interest, the company organises free test-ride camps in colleges and shopping malls and advertises on social media.',
    subparts: [
      { q: 'Long battery range and removable battery belong to which P?', options: ['Price', 'Product', 'Place', 'Promotion'], answer: 1, why: 'Features and benefits of the offering are the product element.', tag: 'Product' },
      { q: 'Easy monthly instalments mainly relate to:', options: ['Product', 'Place', 'Price', 'Promotion'], answer: 2, why: 'Payment terms are part of pricing decisions.', tag: 'Price' },
      { q: 'Online booking and company stores are:', options: ['Place / distribution', 'Promotion only', 'Product design', 'Pricing'], answer: 0, why: 'Channels making the scooter available are place decisions.', tag: 'Place' },
      { q: 'Free test-ride camps are an example of:', options: ['Personal selling only', 'Sales promotion', 'Public relations only', 'Packaging'], answer: 1, why: 'Short-term incentive/experience to encourage purchase is sales promotion.', tag: 'Promotion' }
    ]
  },
  {
    id: 'history-gandhi-satyagraha',
    topicSlug: '',
    classLevel: '12', subject: 'History', topic: 'Mahatma Gandhi and the Nationalist Movement',
    title: 'Case: Champaran, Kheda and Ahmedabad',
    stimulus: 'In Champaran in 1917 Gandhi investigated the exploitation of indigo peasants by planters. In Kheda he supported peasants demanding remission of land revenue after crop failure. In Ahmedabad he mediated between mill owners and workers demanding better wages. In each place he first studied facts, negotiated, and used non-violent pressure rather than violence.',
    subparts: [
      { q: 'The method linking all three struggles is:', options: ['Armed revolt', 'Satyagraha', 'Separate electorates', 'Boycott of elections only'], answer: 1, why: 'Truthful, non-violent investigation, negotiation and pressure is satyagraha.', tag: 'Satyagraha' },
      { q: 'In Champaran, peasants were forced to grow:', options: ['Cotton', 'Indigo on part of their land', 'Tea', 'Opium only'], answer: 1, why: 'The tinkathia system forced indigo cultivation on 3/20 of land.', tag: 'Champaran' },
      { q: 'These local struggles helped Gandhi because they:', options: ['Made him a member of the Viceroy council', 'Connected nationalism to everyday economic grievances', 'Ended British rule immediately', 'Won separate electorates'], answer: 1, why: 'Peasants and workers saw nationalism addressing their daily problems.', tag: 'Mass nationalism' },
      { q: 'In Ahmedabad, Gandhi supported:', options: ['Mill owners against workers', 'Workers demanding better wages', 'Planters', 'Zamindars'], answer: 1, why: 'He mediated and fasted in support of mill workers wage demand.', tag: 'Ahmedabad mill strike' }
    ]
  },
  {
    id: 'political-science-un-security-council',
    topicSlug: '',
    classLevel: '12', subject: 'Political Science', topic: 'International Organisations - United Nations',
    title: 'Case: A veto blocks Security Council action',
    stimulus: 'A powerful state invades its smaller neighbour. Many countries demand sanctions and a ceasefire. In the UN Security Council, a draft resolution for sanctions is supported by most members, but one permanent member uses its veto and the resolution fails. The UN General Assembly then passes a resolution condemning the invasion, and relief agencies begin helping refugees.',
    subparts: [
      { q: 'Why did the Security Council resolution fail?', options: ['General Assembly vetoed it', 'A permanent member used its veto', 'UN has no Security Council', 'Refugees opposed it'], answer: 1, why: 'Any permanent member veto blocks a substantive Council resolution.', tag: 'Veto power' },
      { q: 'General Assembly resolutions are generally:', options: ['Binding like court orders', 'Recommendatory in nature', 'Military orders', 'Secret'], answer: 1, why: 'The Assembly deliberates and recommends; it cannot enforce like the Council.', tag: 'General Assembly' },
      { q: 'Which reform is commonly demanded for the Security Council?', options: ['Abolish the UN', 'Expand membership to include developing countries like India', 'Remove all non-permanent members', 'Give veto to every member'], answer: 1, why: 'Reform demands wider, more representative permanent and non-permanent membership.', tag: 'UN reform' },
      { q: 'UN agency mainly helping refugees is:', options: ['WHO', 'UNHCR', 'IMF', 'UNESCO'], answer: 1, why: 'UNHCR is the UN refugee agency; WHO works on health.', tag: 'UN agencies' }
    ]
  },
  {
    id: 'geography-demographic-transition',
    topicSlug: '',
    classLevel: '12', subject: 'Geography', topic: 'The World Population - Demographic Transition',
    title: 'Case: Three countries, three population stages',
    stimulus: 'Country A has high birth rate and high death rate, so population grows slowly. Country B has rapidly falling death rate due to better medicine and food supply, but birth rate remains high, so population grows very fast. Country C has low birth rate and low death rate, with an ageing population and slow growth. A geographer asks students to link each country to a stage of demographic transition.',
    subparts: [
      { q: 'Country B is in which stage?', options: ['Stage 1', 'Stage 2 - population explosion', 'Stage 4 only', 'No transition'], answer: 1, why: 'Death rate falls first while birth rate stays high, causing rapid growth.', tag: 'Transition stages' },
      { q: 'Population growth is fastest in:', options: ['Country A', 'Country B', 'Country C', 'All equally'], answer: 1, why: 'The gap between high births and falling deaths is widest in stage 2.', tag: 'Population explosion' },
      { q: 'Country C most likely faces:', options: ['Very young population', 'Ageing population and labour shortage concerns', 'High infant mortality', 'No urbanisation'], answer: 1, why: 'Low fertility and long life expectancy raise the share of elderly.', tag: 'Ageing' },
      { q: 'Death rate usually falls before birth rate because of:', options: ['Family planning first', 'Better medicine, sanitation and food supply', 'Migration only', 'War'], answer: 1, why: 'Health and nutrition improvements cut mortality before family norms change.', tag: 'Mortality decline' }
    ]
  },
  {
    id: 'psychology-stress-coping',
    topicSlug: '',
    classLevel: '12', subject: 'Psychology', topic: 'Meeting Life Challenges - Stress and Coping',
    title: 'Case: A student before board exams',
    stimulus: 'Before board exams, a student sleeps poorly, feels anxious and finds it hard to concentrate. She makes a realistic study timetable, asks her teacher to clear doubts, and takes short walks in the evening. On some days, however, she avoids revision completely and spends hours scrolling on her phone to escape the anxiety.',
    subparts: [
      { q: 'Poor sleep, anxiety and poor concentration are:', options: ['Causes of stress only', 'Effects / symptoms of stress', 'Personality traits', 'Therapy techniques'], answer: 1, why: 'Stress shows physiological, emotional and cognitive effects.', tag: 'Stress effects' },
      { q: 'Making a timetable and asking the teacher are:', options: ['Avoidance coping', 'Problem-focused coping', 'Defence mechanisms', 'Social loafing'], answer: 1, why: 'Direct action on the stressor is problem-focused coping.', tag: 'Problem-focused coping' },
      { q: 'Avoiding revision and scrolling to escape anxiety is:', options: ['Problem-focused coping', 'Emotion-focused / avoidance coping', 'Systematic desensitisation', 'Attribution'], answer: 1, why: 'Escaping the feeling without solving the problem is avoidance coping.', tag: 'Avoidance coping' },
      { q: 'Which suggestion is healthiest?', options: ['Study all night daily', 'Regular sleep, exercise and planned breaks', 'Skip meals to save time', 'Compare marks hourly with friends'], answer: 1, why: 'Sleep, exercise and breaks restore attention and reduce distress.', tag: 'Healthy coping' }
    ]
  },
  {
    id: 'sociology-rural-change',
    topicSlug: '',
    classLevel: '12', subject: 'Sociology', topic: 'Change and Development in Rural Society',
    title: 'Case: Power and work change in a village',
    stimulus: 'In a village, a dominant caste landowner once decided most disputes. Now an elected sarpanch from a backward caste leads the panchayat. Many farm labourers migrate seasonally to cities for work, while a self-help group of women runs a dairy and sells milk to a cooperative. Young people use mobile phones for prices, jobs and banking.',
    subparts: [
      { q: 'Decline of the landowner authority shows:', options: ['No social change', 'Weakening of traditional dominant caste power', 'End of agriculture', 'Urbanisation only'], answer: 1, why: 'Democratic institutions and new occupations reduce hereditary dominance.', tag: 'Dominant caste' },
      { q: 'Elected sarpanch leading the panchayat reflects:', options: ['Colonial rule', 'Democratic decentralisation', 'Sanskritisation', 'Communalism'], answer: 1, why: 'Panchayati Raj gives elected local self-government.', tag: 'Panchayati Raj' },
      { q: 'Seasonal migration of labourers mainly indicates:', options: ['Surplus village jobs', 'Search for livelihood beyond seasonal farm work', 'End of caste', 'Green Revolution failure only'], answer: 1, why: 'Workers move where work and wages are available.', tag: 'Migration' },
      { q: 'Women self-help group running a dairy shows:', options: ['Social exclusion', 'Women empowerment and non-farm income', 'Joint family decline only', 'Regionalism'], answer: 1, why: 'Collective enterprise gives women income, credit access and confidence.', tag: 'SHG empowerment' }
    ]
  }

];

export const getCaseSet = (id) => CASE_SETS.find((c) => c.id === id) || null;
export const getCaseSetByTopicSlug = (slug) => CASE_SETS.find((c) => c.topicSlug === slug) || null;

// answers: array of selected option index or null per sub-part.
// perPartSeconds: array of seconds spent on each sub-part.
// secondsUsed: total elapsed seconds for the case (reading + answering).
export const computeCaseResult = (caseSet, answers, perPartSeconds, secondsUsed) => {
  const totalMarks = caseSet.subparts.length;
  const budgetSeconds = totalMarks * CASE_BUDGET_SECONDS_PER_MARK;
  let marksEarned = 0;
  let attempted = 0;
  const weakTags = [];
  const slowTags = [];
  caseSet.subparts.forEach((part, i) => {
    const selected = answers[i];
    if (selected !== null && selected !== undefined) attempted += 1;
    const correct = selected === part.answer;
    if (correct) marksEarned += 1;
    else if (!weakTags.includes(part.tag)) weakTags.push(part.tag);
    const spent = perPartSeconds[i] || 0;
    if (spent > 120 && !slowTags.includes(part.tag)) slowTags.push(part.tag);
  });
  const safeSeconds = Math.max(1, Math.round(secondsUsed || 0));
  const accuracyPct = Math.round((marksEarned / totalMarks) * 100);
  const paceSecPerMark = Math.round(safeSeconds / totalMarks);
  const marksPerMinute = Math.round((marksEarned / (safeSeconds / 60)) * 100) / 100;
  const marksAtRisk = totalMarks - marksEarned;
  const withinBudget = safeSeconds <= budgetSeconds;
  let verdict;
  if (marksEarned === totalMarks && withinBudget) verdict = 'Exam-ready pace: full marks inside the time budget.';
  else if (marksEarned === totalMarks) verdict = 'Accurate but slow: full marks, but over the time budget. Speed is your next gain.';
  else if (withinBudget) verdict = 'Fast but marks lost: pace is fine, accuracy is your next gain.';
  else verdict = 'Marks and time both at risk: revise the weak parts below, then retry this case.';
  const nextFocus = weakTags.length
    ? weakTags
    : slowTags.length
      ? slowTags
      : ['Keep pace: try another case or a full guest challenge'];
  return {
    totalMarks,
    marksEarned,
    attempted,
    accuracyPct,
    secondsUsed: safeSeconds,
    budgetSeconds,
    withinBudget,
    paceSecPerMark,
    marksPerMinute,
    marksAtRisk,
    weakTags,
    slowTags,
    nextFocus,
    verdict
  };
};
