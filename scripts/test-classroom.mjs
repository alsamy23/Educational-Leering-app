import assert from 'node:assert';
import {
  newClassroomToken, CLASSROOM_TOKEN_RE, isClassroomExpired, clampExpiryDays,
  sortClassroomResults, aggregateWeakTopics, classroomSummary, resultsToCsv,
} from '../lib/classroomLogic.ts';

const t1 = newClassroomToken(); const t2 = newClassroomToken();
assert.match(t1, CLASSROOM_TOKEN_RE); assert.notEqual(t1, t2); assert.ok(t1.length >= 32);
assert.equal(isClassroomExpired(Date.now() - 1), true);
assert.equal(isClassroomExpired(Date.now() + 60000), false);
assert.equal(clampExpiryDays(0), 1); assert.equal(clampExpiryDays(99), 30); assert.equal(clampExpiryDays(NaN), 7);

const results = [
  { studentName: 'Aarav', classLabel: 'Class 10-A', score: 4, total: 5, totalTimeSec: 120, missedTags: ['Light'], submittedAtMs: 2 },
  { studentName: 'Meera', classLabel: 'Class 10-A', score: 5, total: 5, totalTimeSec: 200, missedTags: [], submittedAtMs: 1 },
  { studentName: 'Kiran', classLabel: 'Class 10-A', score: 4, total: 5, totalTimeSec: 90, missedTags: ['Light', 'Mirror formula'], submittedAtMs: 3 },
];
assert.deepEqual(sortClassroomResults(results).map(r => r.studentName), ['Meera', 'Kiran', 'Aarav']);
const weak = aggregateWeakTopics(results);
assert.equal(weak[0].tag, 'Light'); assert.equal(weak[0].students, 2); assert.equal(weak[0].missed, 2);
const sum = classroomSummary(results);
assert.equal(sum.students, 3); assert.equal(sum.fullMarks, 1); assert.equal(sum.avgScorePct, 87);
assert.ok(resultsToCsv(results).includes('"Meera"'));
console.log('classroom logic tests passed');
