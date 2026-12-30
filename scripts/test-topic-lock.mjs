import assert from 'node:assert';
import { getPeBank, validateTopicLock, PE_BANKS, detectDomain } from '../lib/topicLock.js';
import { OFFLINE_BANKS, getOfflineBank, findBankByTopic } from '../lib/offlineBanks.js';
import { BOARD_TOPICS } from '../lib/boardTopics.js';

// --- Original screenshot case: Class 12 PE Management of sporting events
const bank = getPeBank('Management of sporting events');
assert.ok(bank, 'management bank exists');
const lock = validateTopicLock(bank.questions, {
  subject: 'Physical Education', topic: 'Management of sporting events', gradeLevel: '12',
});
assert.ok(lock.ok, `management bank passes topic-lock (${lock.relevantCount}/5)`);

const lightQuestions = [
  { text: 'A convex lens has a focal length of 15 cm. Where is the image formed?', options: ['At 30 cm, real and inverted'], explanation: 'Object at 2F of convex lens, refraction.' },
  { text: 'Which mirror is used as a rear-view mirror in vehicles?', options: ['Convex mirror'], explanation: 'Convex mirror gives wider field of view.' },
];
const bad = validateTopicLock(lightQuestions, {
  subject: 'Physical Education', topic: 'Management of sporting events', gradeLevel: '12',
});
assert.equal(bad.relevantCount, 0, 'light questions rejected for PE topic');

// --- Every offline bank: 5 questions, 4 options, passes its own lock
for (const b of OFFLINE_BANKS) {
  assert.equal(b.questions.length, 5, `${b.id} has 5 questions`);
  for (const question of b.questions) {
    assert.equal(question.options.length, 4, `${b.id} 4 options`);
    assert.ok(question.correctIndex >= 0 && question.correctIndex < 4, `${b.id} correctIndex`);
    assert.ok(question.explanation.length > 10, `${b.id} explanation`);
  }
  const l = validateTopicLock(b.questions, {
    subject: b.subject, topic: b.title, gradeLevel: b.classLevel || '',
  });
  assert.ok(l.ok, `${b.id} (${b.classLevel} ${b.subject} ${b.title}) passes own lock ${l.relevantCount}/5 domain=${l.domain}`);
}

// --- Every board topic has a matched offline bank for its class+subject
for (const t of BOARD_TOPICS) {
  const found = getOfflineBank({ classLevel: t.classLevel, subject: t.subject, topic: t.topic });
  assert.ok(found, `offline bank for Class ${t.classLevel} ${t.subject} ${t.topic}`);
  assert.equal(found.questions.length, 5);
}

// --- All Daily Board 20 class+subject combos have at least one bank
const DAILY = {
  '10': ['Mathematics', 'Science', 'English', 'Social Science'],
  '12': ['Physical Education', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English'],
};
for (const [cls, subjects] of Object.entries(DAILY)) {
  for (const subject of subjects) {
    assert.ok(
      OFFLINE_BANKS.some(b => b.classLevel === cls && b.subject === subject),
      `bank exists Class ${cls} ${subject}`);
  }
}

// --- Domain detection is subject-first (audit regression)
assert.equal(detectDomain({ subject: 'Science', topic: 'Electricity' }), 'physics');
assert.equal(detectDomain({ subject: 'Science', topic: 'Life Processes' }), 'biology');
assert.equal(detectDomain({ subject: 'Science', topic: 'Chemical Reactions and Equations' }), 'chemistry');
assert.equal(detectDomain({ subject: 'Physics', topic: 'Current Electricity' }), 'physics');
assert.equal(detectDomain({ subject: 'English', topic: 'Light in the poem' }), 'english');
assert.equal(detectDomain({ subject: 'Mathematics', topic: 'Quadratic Equations' }), 'maths');

// --- Cross-subject contamination: Light questions rejected everywhere
// except the actual Light topic; PE questions rejected for other subjects.
for (const t of BOARD_TOPICS) {
  if (/light/i.test(t.topic)) continue;
  const l = validateTopicLock(lightQuestions, { subject: t.subject, topic: t.topic, gradeLevel: t.classLevel });
  assert.equal(l.relevantCount, 0, `light rejected for ${t.subject} ${t.topic}`);
}
const peQuestions = getPeBank('Management of sporting events').questions;
for (const [subject, topic] of [
  ['Mathematics', 'Quadratic Equations'], ['Chemistry', 'Electrochemistry'],
  ['Biology', 'Molecular Basis of Inheritance'], ['English', 'Notice Writing'],
  ['Social Science', 'Nationalism in India'], ['Physics', 'Current Electricity'],
]) {
  const l = validateTopicLock(peQuestions, { subject, topic, gradeLevel: '12' });
  assert.equal(l.relevantCount, 0, `PE rejected for ${subject} ${topic} (got ${l.relevantCount})`);
}

// --- Offline matching is strict: wrong class/subject -> null (block)
assert.equal(getOfflineBank({ classLevel: '10', subject: 'Science', topic: 'Management of sporting events' }), null);
assert.equal(getOfflineBank({ classLevel: '12', subject: 'English', topic: 'Writing Skills Notice and Invitation' })?.id,
  'cbse-class-12-english-writing-skills-notice-invitation');
assert.equal(getOfflineBank({ classLevel: '12', subject: 'Physics', topic: 'Electricity' })?.subject, 'Physics');
assert.equal(getOfflineBank({ classLevel: '10', subject: 'Physics', topic: 'Electricity' })?.subject, 'Science',
  'class 10 sub-subject name maps to Science bank');
assert.equal(getOfflineBank({ classLevel: '10', subject: 'Mathematics', topic: 'Underwater Basket Weaving' }), null);
assert.equal(findBankByTopic('Electrochemistry')?.subject, 'Chemistry');
assert.equal(findBankByTopic('Management of sporting events')?.subject, 'Physical Education');

// --- Legit board sample questions all pass their own lock now
for (const t of BOARD_TOPICS) {
  const qs = t.questions.map(x => ({ text: x.q, options: x.options, explanation: x.why }));
  const l = validateTopicLock(qs, { subject: t.subject, topic: t.topic, gradeLevel: t.classLevel });
  assert.ok(l.ok, `board samples pass: ${t.subject} ${t.topic} ${l.relevantCount}/3`);
}

console.log(`topic-lock OK: ${OFFLINE_BANKS.length} offline banks (${PE_BANKS.length} PE units), ` +
  `${BOARD_TOPICS.length} board topics matched, cross-subject contamination rejected`);
