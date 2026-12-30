// Validates Daily Board 20 per class + subject: pool depth, rotation,
// streak, sharing and SEO landing.
import {
  DAILY_POOL,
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
for (const [combo, n] of Object.entries(counts)) {
  check(n >= 60, `${combo} pool ${n} < 60 (rotation too thin)`);
}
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
    'Physical Education', 'Social Science', '20 per class per subject', 'sub=physics', 'sub=science']) {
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
console.log('test-daily-board20: OK - per class+subject pools, 30-day rotation all combos, streak, share, SEO, sitemap');
