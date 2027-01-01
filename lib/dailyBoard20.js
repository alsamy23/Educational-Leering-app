// Daily Board 20: select Class 10 or 12 and a subject, get 20 important /
// expected-type board questions for that class + subject, rotating daily
// by India (IST) date. Same 20 for every student of that class + subject
// on the same day; a fresh set tomorrow.
// Questions come from the teacher-checked Topic Page V2 pool plus extra
// daily banks per subject (original practice questions based on the CBSE
// syllabus - not copied board papers, never guaranteed in any exam).
import { BOARD_TOPICS } from './boardTopics.js';
import { getTopicV2, TIME_BUDGETS } from './topicV2.js';
import { ENGLISH_EXTRA } from './dailyExtra/english.js';
import { PHYSICS_CHEMISTRY_EXTRA } from './dailyExtra/physicsChemistry.js';
import { BIOLOGY_SST_EXTRA } from './dailyExtra/biologySst.js';
import { MATHS_EXTRA } from './dailyExtra/maths.js';
import { COMMERCE_EXTRA } from './dailyExtra/commerce.js';
import { ECONOMICS_MARKETING_EXTRA } from './dailyExtra/economicsMarketing.js';
import { HUMANITIES_EXTRA } from './dailyExtra/humanities.js';
import { HUMANITIES2_EXTRA } from './dailyExtra/humanities2.js';
import { HINDI_IT_EXTRA } from './dailyExtra/hindiIt.js';

export const DAILY_PATH = '/daily-board-20';
export const DAILY_SITE_URL = `https://scholarearn.com${DAILY_PATH}`;

// Subjects offered per board class. 20 questions per class per subject daily.
// Class 10: core subjects + Hindi + Information Technology (skill subject).
// Class 12: Science, Commerce and Humanities streams plus language/skill
// subjects (English, Hindi, Physical Education, Marketing). Some subjects
// (e.g. Economics, Mathematics, English) are offered across streams by
// schools; each subject appears once here so a student picks it directly.
export const DAILY_SUBJECTS = {
  '10': ['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Information Technology'],
  '12': [
    'Physics', 'Chemistry', 'Biology', 'Mathematics',
    'Accountancy', 'Business Studies', 'Economics',
    'History', 'Political Science', 'Geography', 'Psychology', 'Sociology',
    'English', 'Hindi', 'Physical Education', 'Marketing'
  ]
};
export const DAILY_DEFAULT = { classLevel: '10', subject: 'Science' };

// Stream grouping for the Daily Board subject picker + Board Coverage UI.
// Every subject in DAILY_SUBJECTS appears in exactly one group per class.
export const DAILY_STREAMS = {
  '10': [
    { label: 'Core subjects', subjects: ['Mathematics', 'Science', 'English', 'Social Science'] },
    { label: 'Language', subjects: ['Hindi'] },
    { label: 'Skill subject', subjects: ['Information Technology'] }
  ],
  '12': [
    { label: 'Science stream', subjects: ['Physics', 'Chemistry', 'Biology', 'Mathematics'] },
    { label: 'Commerce stream', subjects: ['Accountancy', 'Business Studies', 'Economics'] },
    { label: 'Humanities stream', subjects: ['History', 'Political Science', 'Geography', 'Psychology', 'Sociology'] },
    { label: 'Language and skill subjects', subjects: ['English', 'Hindi', 'Physical Education', 'Marketing'] }
  ]
};

// Honest coverage gaps: board subjects NOT in Daily Board 20 yet. Shown in
// the Board Coverage section so students are never misled into thinking
// every CBSE subject is covered. Timed topic challenges may still exist
// for some of these in the main app.
export const DAILY_COVERAGE_GAPS = {
  '10': [
    'Sanskrit', 'Urdu and regional languages', 'Home Science',
    'Artificial Intelligence', 'Financial Literacy', 'other skill subjects'
  ],
  '12': [
    'Applied Mathematics', 'Computer Science', 'Informatics Practices',
    'Entrepreneurship', 'Legal Studies', 'Home Science', 'Sanskrit',
    'Urdu and regional languages', 'other skill subjects'
  ]
};

export const dailyStreamLabel = (classLevel, subject) => {
  const group = (DAILY_STREAMS[String(classLevel)] || []).find((g) => g.subjects.includes(subject));
  return group ? group.label : '';
};

export const subjectSlug = (subject) =>
  String(subject || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const resolveDailySelection = (classLevel, subject) => {
  const cls = DAILY_SUBJECTS[String(classLevel)] ? String(classLevel) : DAILY_DEFAULT.classLevel;
  const wanted = String(subject || '').toLowerCase();
  const match = DAILY_SUBJECTS[cls].find(
    (s) => s.toLowerCase() === wanted || subjectSlug(s) === wanted
  );
  const fallback = cls === '12' ? 'Physical Education' : DAILY_DEFAULT.subject;
  return { classLevel: cls, subject: match || fallback };
};

export const dailySelectionUrl = (classLevel, subject) => {
  const sel = resolveDailySelection(classLevel, subject);
  return `${DAILY_PATH}?class=${sel.classLevel}&sub=${subjectSlug(sel.subject)}`;
};

// Same marks distribution as a topic page: 6x1 + 4x2 + 4x3 + 3x4 + 3x5 = 20.
export const DAILY_MARKS_DISTRIBUTION = [
  { marks: 1, count: 6 },
  { marks: 2, count: 4 },
  { marks: 3, count: 4 },
  { marks: 4, count: 3 },
  { marks: 5, count: 3 }
];

export const DAILY_BUDGET_MINUTES = { 1: 1, 2: 2.5, 3: 3.5, 4: 5.5, 5: 6.5 };
export const DAILY_TOTAL_MARKS = DAILY_MARKS_DISTRIBUTION.reduce((s, d) => s + d.marks * d.count, 0);
export const DAILY_TOTAL_BUDGET_MINUTES = DAILY_MARKS_DISTRIBUTION.reduce(
  (s, d) => s + DAILY_BUDGET_MINUTES[d.marks] * d.count,
  0
);

const budgetFor = (marks) => (TIME_BUDGETS.find((b) => b.marks === marks) || {}).budget || '';
const challengeUrlFor = (classLevel, subject, topic) =>
  `/?audience=School&board=CBSE&class=${classLevel}&subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}&level=1&timer=45`;

// Pool part 1: every Class 10 / 12 board topic with its 20 V2 questions.
const topicPool = BOARD_TOPICS.filter((t) => t.classLevel === '10' || t.classLevel === '12')
  .flatMap((t) => {
    const v2 = getTopicV2(t.slug);
    if (!v2) return [];
    return v2.questions20.map((item, index) => ({
      id: `${t.slug}#${index}`,
      slug: t.slug,
      classLevel: t.classLevel,
      subject: t.subject,
      topic: t.topic,
      marks: item.marks,
      type: item.type,
      q: item.q,
      skeleton: item.skeleton,
      budget: budgetFor(item.marks),
      budgetMinutes: DAILY_BUDGET_MINUTES[item.marks] || item.marks * 1.5,
      topicUrl: `/topics/${t.slug}`,
      challengeUrl: challengeUrlFor(t.classLevel, t.subject, t.topic)
    }));
  });

// Pool part 2: extra daily banks so every class + subject has enough
// questions to rotate (thin subjects would otherwise repeat the same 20).
const EXTRA_BANKS = [
  ['english', ENGLISH_EXTRA],
  ['physics-chemistry', PHYSICS_CHEMISTRY_EXTRA],
  ['biology-sst', BIOLOGY_SST_EXTRA],
  ['maths', MATHS_EXTRA],
  ['commerce', COMMERCE_EXTRA],
  ['economics-marketing', ECONOMICS_MARKETING_EXTRA],
  ['humanities', HUMANITIES_EXTRA],
  ['humanities2', HUMANITIES2_EXTRA],
  ['hindi-it', HINDI_IT_EXTRA]
];
const extraPool = EXTRA_BANKS.flatMap(([bank, items]) =>
  (items || []).map((item, index) => ({
    id: `daily-extra-${bank}#${index}`,
    slug: '',
    classLevel: String(item.classLevel),
    subject: item.subject,
    topic: item.topic,
    marks: item.marks,
    type: item.type,
    q: item.q,
    skeleton: item.skeleton,
    budget: budgetFor(item.marks),
    budgetMinutes: DAILY_BUDGET_MINUTES[item.marks] || item.marks * 1.5,
    topicUrl: '/topics',
    challengeUrl: challengeUrlFor(String(item.classLevel), item.subject, item.topic)
  }))
);

export const DAILY_POOL = [...topicPool, ...extraPool];

// Pool size per class + subject (for honesty checks / UI copy).
export const dailyPoolCounts = () => {
  const counts = {};
  for (const cls of Object.keys(DAILY_SUBJECTS)) {
    for (const subject of DAILY_SUBJECTS[cls]) {
      counts[`${cls} ${subject}`] = DAILY_POOL.filter(
        (i) => i.classLevel === cls && i.subject === subject
      ).length;
    }
  }
  return counts;
};

// --- IST date handling -------------------------------------------------------
export const istDateKey = (date = new Date()) => {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value;
    const key = `${get('year')}-${get('month')}-${get('day')}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return key;
  } catch { /* fall through to offset math */ }
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
};

export const isDateKey = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

export const addDaysToKey = (dateKey, days) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d) + days * 24 * 60 * 60 * 1000;
  return new Date(utc).toISOString().slice(0, 10);
};

export const formatDateKey = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(Date.UTC(y, m - 1, d)));
};

// --- Deterministic daily rotation -------------------------------------------
const hashSeed = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const mulberry32 = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Picks today's 20 for one class + subject. Per marks group the pool is
// shuffled in blocks (seeded by block + class + subject + marks) and each
// day takes the next slice, so consecutive days are disjoint within a
// block and the shuffle changes every block - fresh sets, low overlap.
const epochDayOf = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
};

export const getDailyBoard20 = (dateKey = istDateKey(), classLevel, subject) => {
  const key = isDateKey(dateKey) ? dateKey : istDateKey();
  const sel = resolveDailySelection(classLevel, subject);
  const pool = DAILY_POOL.filter((i) => i.classLevel === sel.classLevel && i.subject === sel.subject);
  const epochDay = epochDayOf(key);
  const picked = [];

  for (const { marks, count } of DAILY_MARKS_DISTRIBUTION) {
    const group = pool.filter((item) => item.marks === marks);
    if (!group.length) continue;
    const period = Math.max(1, Math.floor(group.length / count));
    const block = Math.floor(epochDay / period);
    const offset = ((epochDay % period) + period) % period;
    const rand = mulberry32(
      hashSeed(`scholarearn-daily-board-20:${sel.classLevel}:${sel.subject}:${marks}:${block}`)
    );
    // Greedy ordering of the whole group: random, preferring topics not
    // used recently so each day's slice spreads across chapters.
    const remaining = group.map((item) => ({ item, jitter: rand() }));
    const ordered = [];
    const topicCounts = {};
    while (remaining.length) {
      let bestIdx = 0;
      let bestScore = -Infinity;
      remaining.forEach(({ item, jitter }, idx) => {
        let score = jitter * 2;
        if (!topicCounts[item.topic]) score += 3;
        else score -= topicCounts[item.topic] * 1.5;
        if (score > bestScore) { bestScore = score; bestIdx = idx; }
      });
      const [chosen] = remaining.splice(bestIdx, 1);
      ordered.push(chosen.item);
      topicCounts[chosen.item.topic] = (topicCounts[chosen.item.topic] || 0) + 1;
    }
    for (let n = 0; n < count; n += 1) {
      picked.push(ordered[(offset * count + n) % ordered.length]);
    }
  }

  const groups = DAILY_MARKS_DISTRIBUTION.map(({ marks }) => ({
    marks,
    budget: budgetFor(marks),
    budgetMinutes: DAILY_BUDGET_MINUTES[marks],
    items: picked.filter((item) => item.marks === marks)
  }));

  return {
    dateKey: key,
    dateLabel: formatDateKey(key),
    classLevel: sel.classLevel,
    subject: sel.subject,
    setKey: `${sel.classLevel}-${subjectSlug(sel.subject)}`,
    poolSize: pool.length,
    items: picked,
    groups,
    totalMarks: picked.reduce((s, item) => s + item.marks, 0),
    totalBudgetMinutes: picked.reduce((s, item) => s + item.budgetMinutes, 0),
    topics: [...new Set(picked.map((item) => item.topic))]
  };
};

// --- Streak (local only, no account, no child data leaves the device) -------
export const computeStreak = (doneDates, todayKey = istDateKey()) => {
  const done = new Set((doneDates || []).filter(isDateKey));
  let cursor = null;
  if (done.has(todayKey)) cursor = todayKey;
  else if (done.has(addDaysToKey(todayKey, -1))) cursor = addDaysToKey(todayKey, -1);
  let streak = 0;
  while (cursor && done.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return {
    streak,
    doneToday: done.has(todayKey),
    totalDone: done.size
  };
};

// --- Sharing ------------------------------------------------------------------
export const dailyShareText = (daily, streak = 0) => {
  const streakLine = streak > 1 ? ` I am on a ${streak}-day streak.` : '';
  const url = `https://scholarearn.com${dailySelectionUrl(daily.classLevel, daily.subject)}`;
  return `Daily Board 20 (${daily.dateLabel}): 20 important CBSE Class ${daily.classLevel} ${daily.subject} questions, grouped by marks with answer skeletons and time budgets.${streakLine} Free practice, no login: ${url}`;
};

export const dailyWhatsAppUrl = (daily, streak = 0) =>
  `https://wa.me/?text=${encodeURIComponent(dailyShareText(daily, streak))}`;
