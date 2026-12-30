// Validates Topic Page V2 data: every board topic has weightage, whole-topic
// map, traps and exactly 20 questions grouped 6/4/4/3/3 by marks, with no
// guaranteed-question claims.
import { BOARD_TOPICS } from '../lib/boardTopics.js';
import { TOPIC_V2, TIME_BUDGETS } from '../lib/topicV2.js';
import { SEO_PAGES } from '../lib/seoPages.js';

let failures = 0;
const check = (cond, msg) => {
  if (!cond) { failures += 1; console.error('FAIL:', msg); }
};

check(BOARD_TOPICS.length === 20, `expected 20 board topics, got ${BOARD_TOPICS.length}`);
check(TIME_BUDGETS.length === 5, 'expected 5 time budgets');

for (const t of BOARD_TOPICS) {
  const v2 = TOPIC_V2[t.slug];
  check(Boolean(v2), `${t.slug}: missing V2 entry`);
  if (!v2) continue;
  check(typeof v2.weightage === 'string' && v2.weightage.length > 40, `${t.slug}: weightage too short`);
  check(Array.isArray(v2.wholeTopic) && v2.wholeTopic.length >= 6, `${t.slug}: wholeTopic needs 6+`);
  check(Array.isArray(v2.traps) && v2.traps.length >= 4, `${t.slug}: traps needs 4+`);
  check(Array.isArray(v2.questions20) && v2.questions20.length === 20, `${t.slug}: questions20 must be 20, got ${v2.questions20?.length}`);
  const dist = [1, 2, 3, 4, 5].map((m) => v2.questions20.filter((q) => q.marks === m).length);
  check(JSON.stringify(dist) === JSON.stringify([6, 4, 4, 3, 3]), `${t.slug}: marks distribution ${dist} != 6,4,4,3,3`);
  for (const q of v2.questions20) {
    check(q.q && q.q.length > 15, `${t.slug}: question too short: ${q.q}`);
    check(q.skeleton && q.skeleton.length > 20, `${t.slug}: skeleton too short for: ${q.q}`);
    check(q.type && q.type.length > 2, `${t.slug}: missing type for: ${q.q}`);
  }
  const allText = JSON.stringify(v2).toLowerCase();
  // Negations ("not guaranteed", "no fixed marks are guaranteed") are the
  // honest disclaimer and are allowed; positive guarantee claims are not.
  const claimText = allText
    .replace(/not (fixed or )?guaranteed/g, '')
    .replace(/no fixed marks are guaranteed/g, '')
    .replace(/never guaranteed/g, '');
  check(!/guaranteed|sure[- ]shot|100% (will|coming)/.test(claimText), `${t.slug}: guaranteed-claim wording found`);
  // Rendered page contains the V2 sections.
  const page = SEO_PAGES.find((p) => p.path === `/topics/${t.slug}`);
  check(Boolean(page), `${t.slug}: SEO page missing`);
  if (page) {
    for (const needle of ['20 Important Questions by Marks', 'Whole Topic Map', 'Topic Weightage', 'Time Traps', 'answer skeleton', 'Not guaranteed']) {
      check(page.bodyHtml.includes(needle), `${t.slug}: page missing "${needle}"`);
    }
  }
}

if (failures) {
  console.error(`test-topic-v2: ${failures} failure(s)`);
  process.exit(1);
}
console.log(`test-topic-v2: OK - ${BOARD_TOPICS.length} topics x 20 questions, marks 6/4/4/3/3, V2 sections rendered`);
