import assert from 'node:assert';
import { getPeBank, validateTopicLock, PE_BANKS } from '../lib/topicLock.js';

// Screenshot case: Class 12 PE Management of sporting events
const bank = getPeBank('Management of sporting events');
assert.ok(bank, 'management bank exists');
assert.equal(bank.questions.length, 5);
const lock = validateTopicLock(bank.questions, {
  subject: 'Physical Education', topic: 'Management of sporting events', gradeLevel: '12',
});
assert.ok(lock.ok, `management bank passes topic-lock (${lock.relevantCount}/5)`);

// The old bug: Light questions stamped with the PE topic must be rejected
const lightQuestions = [
  { text: 'A convex lens has a focal length of 15 cm. Where is the image formed?', options: ['At 30 cm, real and inverted'], explanation: 'Object at 2F of convex lens.', topicTag: 'Management of sporting events' },
  { text: 'Which mirror is used as a rear-view mirror in vehicles?', options: ['Convex mirror'], explanation: 'Convex mirror gives wider field of view.', topicTag: 'Management of sporting events' },
  { text: 'Why does light bend towards the normal entering glass?', options: ['Speed decreases; lateral displacement'], explanation: 'Refraction in glass slab.', topicTag: 'Management of sporting events' },
];
const bad = validateTopicLock(lightQuestions, {
  subject: 'Physical Education', topic: 'Management of sporting events', gradeLevel: '12',
});
assert.equal(bad.ok, false, 'light questions rejected for PE topic');
assert.equal(bad.relevantCount, 0, 'no light question counted relevant');

// Every PE bank passes its own topic-lock and has 5 questions
for (const b of PE_BANKS) {
  assert.equal(b.questions.length, 5, `${b.id} has 5`);
  const l = validateTopicLock(b.questions, { subject: 'Physical Education', topic: b.title, gradeLevel: '12' });
  assert.ok(l.ok, `${b.id} passes (${l.relevantCount}/5)`);
  for (const question of b.questions) {
    assert.equal(question.options.length, 4, `${b.id} 4 options`);
    assert.ok(question.correctIndex >= 0 && question.correctIndex < 4);
  }
}

// Unknown PE topic has no bank (caller must block, not substitute)
assert.equal(getPeBank('Underwater Basket Weaving'), null);

console.log(`topic-lock OK: ${PE_BANKS.length} PE banks, management 5/5, light-for-PE rejected`);
