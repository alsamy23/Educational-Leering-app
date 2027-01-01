// Validates Case-Study Speed Mode data + scoring logic.
import { CASE_SETS, computeCaseResult, getCaseSetByTopicSlug } from '../lib/caseStudy.js';
import { BOARD_TOPICS } from '../lib/boardTopics.js';
import { SEO_PAGES } from '../lib/seoPages.js';
import { DAILY_SUBJECTS } from '../lib/dailyBoard20.js';

let failures = 0;
const check = (cond, msg) => {
  if (!cond) { failures += 1; console.error('FAIL:', msg); }
};

check(CASE_SETS.length >= 17, `expected 17+ case sets, got ${CASE_SETS.length}`);
check(new Set(CASE_SETS.map((c) => c.id)).size === CASE_SETS.length, 'duplicate case ids');
// Stream-subject competency coverage (Daily Board expansion).
for (const subject of ['Accountancy', 'Business Studies', 'Economics', 'Marketing',
  'History', 'Political Science', 'Geography', 'Psychology', 'Sociology']) {
  check(
    CASE_SETS.some((c) => c.classLevel === '12' && c.subject === subject),
    `missing Class 12 case set for ${subject}`
  );
}
const slugs = new Set(BOARD_TOPICS.map((t) => t.slug));
for (const c of CASE_SETS) {
  // Sets either link to a Topic Page V2 page, or (new stream subjects with
  // no topic page yet) carry an empty topicSlug and link to Daily Board 20.
  if (c.topicSlug) {
    check(slugs.has(c.topicSlug), `${c.id}: topicSlug not a board topic`);
  } else {
    check(
      (DAILY_SUBJECTS[c.classLevel] || []).includes(c.subject),
      `${c.id}: empty topicSlug but subject not in Daily Board 20`
    );
  }
  check(c.stimulus.length > 200, `${c.id}: stimulus too short`);
  check(c.subparts.length === 4, `${c.id}: must have 4 sub-parts`);
  for (const p of c.subparts) {
    check(p.options.length === 4, `${c.id}: sub-part needs 4 options`);
    check(p.answer >= 0 && p.answer < 4, `${c.id}: answer index out of range`);
    check(p.why.length > 20 && p.tag.length > 2, `${c.id}: why/tag too short`);
  }
  if (c.topicSlug) check(getCaseSetByTopicSlug(c.topicSlug)?.id === c.id, `${c.id}: topic lookup mismatch`);
}

// Perfect fast run
const pe = CASE_SETS[0];
const perfect = computeCaseResult(pe, pe.subparts.map((p) => p.answer), [40, 50, 60, 45], 270);
check(perfect.marksEarned === 4 && perfect.accuracyPct === 100, 'perfect run marks/accuracy');
check(perfect.withinBudget && perfect.budgetSeconds === 360, 'perfect run budget');
check(perfect.paceSecPerMark === 68, `pace ${perfect.paceSecPerMark} != 68`);
check(perfect.marksAtRisk === 0 && perfect.weakTags.length === 0, 'perfect run risk/weak');

// Slow + wrong + skipped run
const weak = computeCaseResult(pe, [pe.subparts[0].answer, (pe.subparts[1].answer + 1) % 4, null, pe.subparts[3].answer], [150, 60, 0, 60], 420);
check(weak.marksEarned === 2 && weak.marksAtRisk === 2, 'weak run marks');
check(!weak.withinBudget, 'weak run over budget');
check(weak.weakTags.length === 2, `weak tags ${weak.weakTags}`);
check(weak.slowTags.includes(pe.subparts[0].tag), 'slow tag detected');
check(weak.nextFocus.length > 0, 'next focus present');

// SEO landing page exists and is indexable content
const page = SEO_PAGES.find((p) => p.path === '/case-study');
check(Boolean(page), '/case-study SEO page missing');
if (page) {
  for (const needle of ['Case-Study Speed Mode', '90 seconds per mark', 'not guaranteed', 'Available Timed Cases',
    'Accountancy', 'Business Studies', 'Economics', 'Marketing', 'History', 'Political Science',
    'Geography', 'Psychology', 'Sociology']) {
    check(page.bodyHtml.includes(needle), `/case-study page missing "${needle}"`);
  }
}
if (page) check(!page.bodyHtml.includes('/case-study?topic="'), 'case-study page has empty topic link');
// Topic pages link into case-study mode
const topicPage = SEO_PAGES.find((p) => p.path === `/topics/${pe.topicSlug}`);
check(topicPage && topicPage.bodyHtml.includes(`/case-study?topic=${pe.topicSlug}`), 'topic page case-study CTA missing');

if (failures) {
  console.error(`test-case-study: ${failures} failure(s)`);
  process.exit(1);
}
console.log(`test-case-study: OK - ${CASE_SETS.length} cases x 4 sub-parts, scoring, SEO page, topic CTA`);
