// Validates Daily Board 20 per class + subject: pool depth, rotation,
// streak, sharing and SEO landing.
import {
  DAILY_COVERAGE_GAPS,
  DAILY_POOL,
  DAILY_STREAMS,
  DAILY_SUBJECTS,
  DAILY_TOTAL_MARKS,
  addDaysToKey,
  computeStreak,
  dailyPoolCounts,
  dailySelectionUrl,
  dailyShareText,
  dailyWhatsAppUrl,
  getDailyBoard20,
  istDateKey,
  resolveDailySelection,
} from '../lib/dailyBoard20.js';
import { SEO_PAGES, buildSitemapXml, getSeoPageByPath } from '../lib/seoPages.js';

let failures = 0;
const check = (cond, msg) => {
  if (!cond) { failures += 1; console.error('FAIL:', msg); }
};

// Pool: Class 10/12 only, every offered class+subject deep enough to rotate.
const counts = dailyPoolCounts();
console.log('pool counts:', counts, 'total', DAILY_POOL.length);
// Original 10 combos keep their deeper pools (>=60); the 12 expansion
// subjects start with a full 40-question bank (2x the daily distribution).
const ORIGINAL_COMBOS = [
  '10 Mathematics', '10 Science', '10 English', '10 Social Science',
  '12 Physical Education', '12 Mathematics', '12 Physics', '12 Chemistry',
  '12 Biology', '12 English',
];
const NEW_COMBOS = [
  '10 Hindi', '10 Information Technology',
  '12 Accountancy', '12 Business Studies', '12 Economics', '12 History',
  '12 Political Science', '12 Geography', '12 Psychology', '12 Sociology',
  '12 Hindi', '12 Marketing',
];
for (const [combo, n] of Object.entries(counts)) {
  check(n >= 40, `${combo} pool ${n} < 40 (rotation too thin)`);
}
for (const combo of ORIGINAL_COMBOS) {
  check(counts[combo] >= 60, `${combo} original pool ${counts[combo]} < 60`);
}
for (const combo of NEW_COMBOS) {
  check(counts[combo] === 40, `${combo} new pool ${counts[combo]} != 40`);
  const [cls, ...rest] = combo.split(' ');
  const subject = rest.join(' ');
  const dist = [1, 2, 3, 4, 5].map(
    (marks) => DAILY_POOL.filter((i) => i.classLevel === cls && i.subject === subject && i.marks === marks).length
  );
  check(dist.join(',') === '12,8,8,6,6', `${combo} pool distribution ${dist} != 12,8,8,6,6`);
}
check(DAILY_POOL.length === 1120, `total pool ${DAILY_POOL.length} != 1120`);
check(
  JSON.stringify(DAILY_SUBJECTS['10']) ===
    JSON.stringify(['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Information Technology']),
  'Class 10 subjects list changed unexpectedly'
);
check(DAILY_SUBJECTS['12'].length === 16, `Class 12 subjects ${DAILY_SUBJECTS['12'].length} != 16`);
// Stream grouping covers every subject exactly once per class.
for (const [cls, subjects] of Object.entries(DAILY_SUBJECTS)) {
  const grouped = DAILY_STREAMS[cls].flatMap((g) => g.subjects);
  check(
    JSON.stringify([...grouped].sort()) === JSON.stringify([...subjects].sort()),
    `Class ${cls} stream grouping does not cover each subject exactly once`
  );
}
const streamLabels12 = DAILY_STREAMS['12'].map((g) => g.label).join(' | ');
for (const needle of ['Science stream', 'Commerce stream', 'Humanities stream']) {
  check(streamLabels12.includes(needle), `Class 12 stream label missing ${needle}`);
}
// Honest coverage gaps are declared, not hidden.
for (const gap of ['Sanskrit', 'Applied Mathematics', 'Entrepreneurship', 'Informatics Practices', 'Computer Science']) {
  check(DAILY_COVERAGE_GAPS['12'].includes(gap), `Class 12 coverage gap missing ${gap}`);
}
check(DAILY_COVERAGE_GAPS['10'].includes('Sanskrit'), 'Class 10 coverage gap missing Sanskrit');
check(DAILY_POOL.every((i) => i.classLevel === '10' || i.classLevel === '12'), 'pool has non-10/12 class');
check(DAILY_POOL.every((i) => i.q.length > 20 && i.skeleton.length > 20), 'pool question/skeleton too short');
check(new Set(DAILY_POOL.map((i) => i.id)).size === DAILY_POOL.length, 'duplicate pool ids');
check(DAILY_TOTAL_MARKS === 53, `total marks ${DAILY_TOTAL_MARKS} != 53`);

// Selection resolution: slug, case, invalid fallbacks.
check(resolveDailySelection('12', 'physics').subject === 'Physics', 'slug resolve');
check(resolveDailySelection('10', 'social-science').subject === 'Social Science', 'slug resolve 2');
check(resolveDailySelection('9', 'Nope').classLevel === '10', 'invalid class fallback');
check(resolveDailySelection('12', 'Science').subject === 'Physical Education', 'subject not in class fallback');
check(dailySelectionUrl('12', 'Physical Education') === '/daily-board-20?class=12&sub=physical-education', 'selection url');
check(resolveDailySelection('10', 'information-technology').subject === 'Information Technology', 'IT slug resolve');
check(resolveDailySelection('10', 'hindi').subject === 'Hindi', 'Class 10 Hindi resolve');
check(resolveDailySelection('12', 'hindi').subject === 'Hindi', 'Class 12 Hindi resolve');
check(resolveDailySelection('12', 'political-science').subject === 'Political Science', 'PolSci slug resolve');
check(resolveDailySelection('12', 'accountancy').subject === 'Accountancy', 'Accountancy resolve');
check(resolveDailySelection('12', 'marketing').subject === 'Marketing', 'Marketing resolve');
check(dailySelectionUrl('12', 'Business Studies') === '/daily-board-20?class=12&sub=business-studies', 'business studies url');

// IST date: 2026-12-30T19:00Z is already 2026-12-31 in India.
check(istDateKey(new Date('2026-12-30T19:00:00Z')) === '2026-12-31', 'IST rollover failed');
check(istDateKey(new Date('2026-12-30T10:00:00Z')) === '2026-12-30', 'IST same-day failed');

// 30 days rotation for EVERY class + subject combo.
for (const [cls, subjects] of Object.entries(DAILY_SUBJECTS)) {
  for (const subject of subjects) {
    let prevIds = null;
    let overlapTotal = 0;
    for (let i = 0; i < 30; i += 1) {
      const key = addDaysToKey('2026-12-30', i);
      const daily = getDailyBoard20(key, cls, subject);
      check(daily.items.length === 20, `${cls} ${subject} ${key}: ${daily.items.length} items`);
      check(daily.items.every((x) => x.classLevel === cls && x.subject === subject),
        `${cls} ${subject} ${key}: wrong class/subject leaked in`);
      check(new Set(daily.items.map((x) => x.id)).size === 20, `${cls} ${subject} ${key}: duplicates`);
      check(daily.groups.map((g) => g.items.length).join(',') === '6,4,4,3,3',
        `${cls} ${subject} ${key}: marks distribution`);
      check(daily.totalMarks === 53, `${cls} ${subject} ${key}: total marks`);
      check(daily.items.every((x) => x.challengeUrl.includes('timer=45')), `${cls} ${subject} ${key}: challenge link`);
      if (prevIds) overlapTotal += daily.items.filter((x) => prevIds.has(x.id)).length;
      prevIds = new Set(daily.items.map((x) => x.id));
    }
    check(overlapTotal / 29 < 6, `${cls} ${subject}: day-to-day overlap ${overlapTotal / 29}`);
    const a = getDailyBoard20('2026-12-30', cls, subject).items.map((x) => x.id).join('|');
    const b = getDailyBoard20('2026-12-30', cls, subject).items.map((x) => x.id).join('|');
    const c = getDailyBoard20('2026-12-31', cls, subject).items.map((x) => x.id).join('|');
    check(a === b, `${cls} ${subject}: same date same set`);
    check(a !== c, `${cls} ${subject}: next day rotates`);
  }
}

// Different subjects same day = different sets.
const sci = getDailyBoard20('2026-12-30', '10', 'Science').items.map((x) => x.id).join('|');
const eng = getDailyBoard20('2026-12-30', '10', 'English').items.map((x) => x.id).join('|');
check(sci !== eng, 'subjects must differ');

// Streak logic.
check(computeStreak([], '2026-12-30').streak === 0, 'empty streak');
check(computeStreak(['2026-12-29'], '2026-12-30').streak === 1, 'yesterday keeps streak alive');
const s = computeStreak(['2026-12-30', '2026-12-29', '2026-12-28', '2026-12-25'], '2026-12-30');
check(s.streak === 3 && s.doneToday && s.totalDone === 4, `streak ${JSON.stringify(s)}`);

// Sharing: honest, class+subject, deep link.
const daily = getDailyBoard20('2026-12-30', '12', 'Physics');
const text = dailyShareText(daily, 3);
check(text.includes('Class 12 Physics'), 'share text missing class/subject');
check(text.includes('https://scholarearn.com/daily-board-20?class=12&sub=physics'), 'share deep link');
check(text.includes('3-day streak'), 'share text missing streak');
check(!/guaranteed|sure-shot|cash/i.test(text), 'share text has dishonest claim');
check(dailyWhatsAppUrl(daily, 3).startsWith('https://wa.me/?text='), 'whatsapp url shape');

// SEO landing + sitemap.
const page = getSeoPageByPath('/daily-board-20');
check(Boolean(page), '/daily-board-20 SEO page missing');
if (page) {
  check(page.changefreq === 'daily', 'daily changefreq');
  for (const needle of ['Daily Board 20', 'not guaranteed', 'answer skeleton', 'Class 10', 'Class 12',
    'Physical Education', 'Social Science', '20 per class per subject', 'sub=physics', 'sub=science',
    'Board Coverage', 'Accountancy', 'Business Studies', 'Economics', 'History', 'Political Science',
    'Geography', 'Psychology', 'Sociology', 'Marketing', 'Hindi', 'Information Technology',
    'Science stream', 'Commerce stream', 'Humanities stream', 'Not in Daily Board 20 yet',
    'Applied Mathematics', 'sub=accountancy', 'sub=information-technology', '1120']) {
    check(page.bodyHtml.includes(needle), `/daily-board-20 page missing "${needle}"`);
  }
  check((page.bodyHtml.match(/Show answer skeleton/g) || []).length === 20, 'landing must hide 20 skeletons');
}
check(buildSitemapXml().includes('https://scholarearn.com/daily-board-20'), 'sitemap missing daily page');
check(SEO_PAGES.length === 29, `SEO pages ${SEO_PAGES.length} != 29`);

if (failures) {
  console.error(`test-daily-board20: ${failures} failure(s)`);
  process.exit(1);
}
console.log('test-daily-board20: OK - 22 class+subject pools (1120), streams, gaps, 30-day rotation all combos, streak, share, SEO, sitemap');
