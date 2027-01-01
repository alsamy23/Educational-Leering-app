import { BOARD_TOPICS } from './boardTopics.js';
import { getTopicV2, TIME_BUDGETS } from './topicV2.js';
import { CASE_SETS } from './caseStudy.js';
import { DAILY_COVERAGE_GAPS, DAILY_STREAMS, DAILY_SUBJECTS, dailyPoolCounts, dailySelectionUrl, getDailyBoard20, istDateKey } from './dailyBoard20.js';

export const SITE_ORIGIN = 'https://scholarearn.com';

export const NON_INDEXABLE_QUERY_KEYS = [
  'topic',
  'level',
  'timer',
  'subject',
  'result',
  'score'
];

const SHARED_HEADER_HTML = `
  <header class="border-b border-white/10 px-4 py-3 bg-[#0f172a]">
    <div class="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
      <a href="/" class="text-xl font-extrabold text-white tracking-tight italic no-underline">ScholarEarn</a>
      <nav aria-label="Primary navigation" class="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-200">
        <a href="/" class="hover:text-sky-300">Home</a>
        <a href="/topics" class="hover:text-sky-300">Board Topics</a>
        <a href="/daily-board-20" class="hover:text-sky-300">Daily Board 20</a>
        <a href="/about" class="hover:text-sky-300">About</a>
        <a href="/rewards" class="hover:text-sky-300">Rewards Rules</a>
      </nav>
    </div>
  </header>`;

const SHARED_FOOTER_HTML = `
  <footer class="border-t border-white/10 px-4 py-6 mt-10 text-center text-xs text-slate-300">
    <nav aria-label="Footer navigation" class="flex flex-wrap justify-center gap-4 font-bold mb-2">
      <a href="/" class="hover:text-sky-300">Home</a>
      <a href="/topics" class="hover:text-sky-300">Board Exam Topics</a>
      <a href="/daily-board-20" class="hover:text-sky-300">Daily Board 20</a>
      <a href="/about" class="hover:text-sky-300">About</a>
      <a href="/privacy" class="hover:text-sky-300">Privacy</a>
      <a href="/terms" class="hover:text-sky-300">Terms</a>
      <a href="/rewards" class="hover:text-sky-300">Rewards Rules</a>
    </nav>
    <p class="text-slate-400">Free to try. Login only to save progress. Rewards are badges and points inside the app. No cash payment.</p>
    <p class="text-slate-400 mt-1">© 2026 ScholarEarn. Contact: <a href="mailto:support@scholarearn.com" class="text-sky-300 underline">support@scholarearn.com</a></p>
  </footer>`;

const wrapPageHtml = (innerHtml) => `
<div class="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col">
  ${SHARED_HEADER_HTML}
  <main class="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
    ${innerHtml}
  </main>
  ${SHARED_FOOTER_HTML}
</div>`;

const esc = (v) => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const challengeUrl = (t) => `/?audience=School&board=CBSE&class=${t.classLevel}&subject=${encodeURIComponent(t.subject)}&topic=${encodeURIComponent(t.topic)}&level=1&timer=45`;
const relatedTopics = (t) => BOARD_TOPICS.filter((x) => x.slug !== t.slug && (x.subject === t.subject || x.classLevel === t.classLevel)).slice(0, 4);

const boardTopicPage = (t) => {
  const path = `/topics/${t.slug}`;
  const v2 = getTopicV2(t.slug);
  const faqs = [
    { q: `How do I practise CBSE Class ${t.classLevel} ${t.topic} faster for the board exam?`, a: `Revise the whole-topic map on this page, work through the 20 important questions by marks with the time budgets shown, then play a free 5-question guest challenge on ${t.topic}. Your result shows accuracy, speed and weak areas so you know what to revise next.` },
    { q: 'Are these 20 questions guaranteed to come in the board exam?', a: 'No. Nobody can guarantee board questions. These are original important and expected-type practice questions based on the CBSE syllabus topic, grouped by marks so you train the question types and time budgets the paper uses. Always verify concepts with your textbook, teacher and the current CBSE sample paper.' },
    { q: 'Can I play without signing up or paying?', a: 'Yes. Play as guest, free to try. Login only to save progress and levels. Rewards are badges and points inside the app - no cash payment.' },
    { q: 'Are these questions from the CBSE board paper?', a: 'No. These are original practice questions based on the CBSE syllabus topic, made for speed training. Always verify concepts with your textbook and teacher.' }
  ];
  const questionsHtml = t.questions.map((item, i) => `
          <div class="border border-[#e4dcc4] rounded-xl p-4 space-y-2">
            <p class="text-sm font-bold text-[#0f172a]">Q${i + 1}. ${esc(item.q)}</p>
            <ol class="list-disc pl-5 text-sm space-y-1 text-[#334155]">${item.options.map((o, j) => `<li>${'ABCD'[j]}. ${esc(o)}</li>`).join('')}</ol>
            <details><summary class="text-xs font-bold text-[#1e3a8a] cursor-pointer">Show answer and explanation</summary>
            <p class="text-sm text-[#334155] mt-1"><strong>Answer: ${'ABCD'[item.answer]}. ${esc(item.options[item.answer])}</strong> - ${esc(item.why)}</p></details>
          </div>`).join('');
  const budgetFor = (marks) => TIME_BUDGETS.find((b) => b.marks === marks);
  const v2GroupsHtml = v2 ? [1, 2, 3, 4, 5].map((marks) => {
    const items = v2.questions20.filter((item) => item.marks === marks);
    if (!items.length) return '';
    const budget = budgetFor(marks);
    return `
          <h3 class="text-base font-extrabold text-[#0f172a] pt-2">${marks}-mark questions (${items.length}) - target ${esc(budget ? budget.budget : '')} each</h3>
          ${items.map((item, i) => `
          <div class="border border-[#e4dcc4] rounded-xl p-4 space-y-2">
            <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">${esc(item.type)} · ${item.marks} mark${item.marks > 1 ? 's' : ''}</p>
            <p class="text-sm font-bold text-[#0f172a]">${esc(item.q)}</p>
            <details><summary class="text-xs font-bold text-[#1e3a8a] cursor-pointer">Show answer skeleton (value points)</summary>
            <p class="text-sm text-[#334155] mt-1">${esc(item.skeleton)}</p></details>
          </div>`).join('')}`;
  }).join('') : '';
  const v2Html = v2 ? `
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Topic Weightage and Expected Question Types</h2>
          <p class="text-sm text-[#334155]">${esc(v2.weightage)}</p>
          <div class="overflow-x-auto">
          <table class="w-full text-sm text-[#334155]">
            <thead><tr class="text-left text-[#0f172a]"><th class="py-1 pr-3">Marks</th><th class="py-1 pr-3">Question type</th><th class="py-1 pr-3">Time budget</th><th class="py-1">How to use the time</th></tr></thead>
            <tbody>${TIME_BUDGETS.map((b) => `<tr class="border-t border-[#e4dcc4] align-top"><td class="py-2 pr-3 font-bold">${b.marks}</td><td class="py-2 pr-3">${esc(b.type)}</td><td class="py-2 pr-3 font-bold">${esc(b.budget)}</td><td class="py-2">${esc(b.plan)}</td></tr>`).join('')}</tbody>
          </table>
          </div>
          <p class="text-xs text-[#475569]">Pace guide: about 1.5 minutes per mark in a 3-hour paper. Train marks per minute, not only accuracy.</p>
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Whole Topic Map - Revise Every Part</h2>
          <ol class="list-decimal pl-5 space-y-2 text-sm text-[#334155]">${v2.wholeTopic.map((g) => `<li>${esc(g)}</li>`).join('')}</ol>
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">20 Important Questions by Marks</h2>
          <p class="text-xs text-[#475569]">Important and expected-type original practice questions grouped by marks. Try each inside its time budget, then open the answer skeleton and check your value points. Not guaranteed board questions.</p>
          ${v2GroupsHtml}
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Time Traps and Common Mistakes</h2>
          <ul class="space-y-2 text-sm text-[#334155]">${v2.traps.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
          <p class="flex flex-wrap gap-2"><a href="${challengeUrl(t)}" class="inline-block px-5 py-3 rounded-xl bg-[#2563eb] text-white font-extrabold text-sm no-underline">Now Test Your Speed - Free Guest Challenge</a> <a href="/case-study?topic=${t.slug}" class="inline-block px-5 py-3 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] font-extrabold text-sm no-underline">Case-Study Speed Mode</a></p>
        </section>` : '';
  return {
    path,
    outputFile: `topics/${t.slug}.html`,
    title: `CBSE Class ${t.classLevel} ${t.topic} 20 Important Questions - Timed Practice | ScholarEarn`,
    description: `CBSE Class ${t.classLevel} ${t.subject} ${t.topic}: topic weightage, whole-topic revision map, 20 important questions grouped by marks with answer skeletons and time budgets, plus a free guest speed challenge.`,
    h1: `CBSE Class ${t.classLevel} ${t.topic} - 20 Important Questions and Timed Practice`,
    changefreq: 'weekly',
    priority: '0.9',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'LearningResource', name: t.title, url: `${SITE_ORIGIN}${path}`, educationalLevel: `Class ${t.classLevel}`, about: `${t.subject} - ${t.topic}`, inLanguage: 'en', isAccessibleForFree: true, provider: { '@type': 'Organization', name: 'ScholarEarn', url: SITE_ORIGIN } },
        { '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Board Exam Topics', item: `${SITE_ORIGIN}/topics` },
          { '@type': 'ListItem', position: 3, name: `Class ${t.classLevel} ${t.topic}`, item: `${SITE_ORIGIN}${path}` }
        ] }
      ]
    },
    bodyHtml: wrapPageHtml(`
      <article class="space-y-6">
        <a href="/topics" class="text-xs font-bold text-sky-300 underline">← All Board Exam Topics</a>
        <div class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">CBSE Class ${t.classLevel} · ${esc(t.subject)} · Board Exam Speed Training</p>
          <h1 class="text-2xl md:text-4xl font-extrabold text-[#1e3a8a]">CBSE Class ${t.classLevel} ${esc(t.topic)} - 20 Important Questions and Timed Practice</h1>
          <p class="text-sm md:text-base text-[#334155] leading-relaxed">Know it? Answer it faster in the exam. Revise the whole topic, work through 20 important questions grouped by marks with answer skeletons and time budgets, then play a free 5-question guest challenge and see your weak areas instantly.</p>
          <p><a href="${challengeUrl(t)}" class="inline-block px-5 py-3 rounded-xl bg-[#2563eb] text-white font-extrabold text-sm no-underline">Play Free Guest Challenge - ${esc(t.topic)}</a></p>
          <p class="text-xs text-[#475569]">Free to try. Login only to save progress. Rewards are badges and points inside the app. No cash payment.</p>
        </div>
        ${v2Html}
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Quick Revision Guide</h2>
          <ul class="space-y-2 text-sm text-[#334155]">${t.guide.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Sample Timed Questions with Answers</h2>
          <p class="text-xs text-[#475569]">Give yourself 45 seconds per question, like a full ScholarEarn round. Original practice questions based on the CBSE syllabus topic.</p>
          ${questionsHtml}
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Frequently Asked Questions</h2>
          ${faqs.map((f) => `<div class="space-y-1"><h3 class="text-sm font-bold text-[#0f172a]">${esc(f.q)}</h3><p class="text-sm text-[#334155]">${esc(f.a)}</p></div>`).join('')}
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">More Board Exam Topics</h2>
          <ul class="space-y-2 text-sm">${relatedTopics(t).map((r) => `<li><a href="/topics/${r.slug}" class="text-[#1e3a8a] font-bold underline">CBSE Class ${r.classLevel} ${esc(r.subject)} - ${esc(r.topic)}</a></li>`).join('')}</ul>
          <p><a href="${challengeUrl(t)}" class="inline-block px-5 py-3 rounded-xl bg-[#2563eb] text-white font-extrabold text-sm no-underline">Start the ${esc(t.topic)} Guest Challenge</a></p>
        </section>
      </article>
    `)
  };
};

const BOARD_TOPIC_PAGES = BOARD_TOPICS.map(boardTopicPage);

const TOPICS_INDEX_PAGE = {
  path: '/topics',
  outputFile: 'topics.html',
  title: 'CBSE Board Exam Topics Classes 6-12 - Timed Practice | ScholarEarn',
  description: 'Trending CBSE board exam topics for Classes 6-12: Physical Education, Maths, Science, English and Social Science. Each topic has weightage, a whole-topic map, 20 important questions by marks with answer skeletons and time budgets, and a free guest challenge.',
  h1: 'CBSE Board Exam Topics - Timed Practice',
  changefreq: 'weekly',
  priority: '0.9',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'CBSE Board Exam Topics - Timed Practice',
    url: `${SITE_ORIGIN}/topics`,
    hasPart: BOARD_TOPICS.map((t) => ({ '@type': 'LearningResource', name: t.title, url: `${SITE_ORIGIN}/topics/${t.slug}` }))
  },
  bodyHtml: wrapPageHtml(`
      <article class="space-y-6">
        <div class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Classes 6-12 · CBSE Board Exam</p>
          <h1 class="text-2xl md:text-4xl font-extrabold text-[#1e3a8a]">CBSE Board Exam Topics - Timed Practice</h1>
          <p class="text-sm md:text-base text-[#334155]">Know it? Answer it faster in the exam. Pick a high-weightage board topic: revise the whole-topic map, work through 20 important questions grouped by marks with answer skeletons and time budgets, then play a free guest challenge or train <a href="/case-study" class="text-[#1e3a8a] font-bold underline">Case-Study Speed Mode</a>.</p>
        </div>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <ul class="space-y-3 text-sm">${BOARD_TOPICS.map((t) => `<li><a href="/topics/${t.slug}" class="text-[#1e3a8a] font-bold underline">CBSE Class ${t.classLevel} ${esc(t.subject)} - ${esc(t.topic)}</a></li>`).join('')}</ul>
        </section>
      </article>
    `)
};


const CASE_STUDY_PAGE = {
  path: '/case-study',
  outputFile: 'case-study.html',
  title: 'CBSE Case Study Questions Practice - Case-Study Speed Mode | ScholarEarn',
  description: 'Practise CBSE 4-mark case study questions against a marks-based timer: read the case, answer four sub-parts, and see accuracy, time per mark, marks at risk and weak parts. Free as guest.',
  h1: 'Case-Study Speed Mode - CBSE Case Study Practice',
  changefreq: 'weekly',
  priority: '0.9',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'LearningResource', name: 'Case-Study Speed Mode', url: `${SITE_ORIGIN}/case-study`, about: 'CBSE case study question practice with marks-based timer', inLanguage: 'en', isAccessibleForFree: true, provider: { '@type': 'Organization', name: 'ScholarEarn', url: SITE_ORIGIN } },
      { '@type': 'FAQPage', mainEntity: [
        { '@type': 'Question', name: 'How does Case-Study Speed Mode work?', acceptedAnswer: { '@type': 'Answer', text: 'Pick a case, start the timer, read the stimulus and answer four 1-mark sub-parts inside a 6-minute budget (90 seconds per mark including reading). Your result shows marks, accuracy, time per mark, marks at risk and the weak part to revise next.' } },
        { '@type': 'Question', name: 'Are these case studies from the CBSE board paper?', acceptedAnswer: { '@type': 'Answer', text: 'No. These are original practice cases based on CBSE syllabus topics, made for speed training. They are not copied board questions and are not guaranteed to appear in any exam.' } },
        { '@type': 'Question', name: 'Can I play without signing up or paying?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Play as guest, free to try. Login only to save progress in the main challenges. Rewards are badges and points inside the app - no cash payment.' } }
      ] },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Case-Study Speed Mode', item: `${SITE_ORIGIN}/case-study` }
      ] }
    ]
  },
  bodyHtml: wrapPageHtml(`
      <article class="space-y-6">
        <div class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">CBSE Board Exam · Competency Questions</p>
          <h1 class="text-2xl md:text-4xl font-extrabold text-[#1e3a8a]">Case-Study Speed Mode</h1>
          <p class="text-sm md:text-base text-[#334155] leading-relaxed">Case-study and competency questions are a large part of the board paper, and they eat time when reading is slow. Train them properly: one case, four 1-mark sub-parts, a 6-minute marks-based timer (90 seconds per mark including reading). Read in about 75 seconds, underline data and keywords, answer sub-parts in order.</p>
          <p class="text-sm text-[#334155]">Your result shows marks, accuracy, time per mark, marks per minute, marks at risk, slow sub-parts and the weak part to revise next - then retry the same case faster.</p>
          <p class="text-xs text-[#475569]">Free as guest. Original practice cases based on CBSE syllabus topics - not copied board questions, not guaranteed in any exam.</p>
        </div>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Available Timed Cases</h2>
          <ul class="space-y-2 text-sm">${CASE_SETS.map((c) => `<li><a href="${c.topicSlug ? `/case-study?topic=${c.topicSlug}` : dailySelectionUrl(c.classLevel, c.subject)}" class="text-[#1e3a8a] font-bold underline">CBSE Class ${c.classLevel} ${esc(c.subject)} - ${esc(c.topic)}</a> <span class="text-[#475569]">(${esc(c.title)})</span></li>`).join('')}</ul>
          <p class="text-sm text-[#334155]">Cases cover Class 10 Science and Social Science, and Class 12 Physical Education, Mathematics, Accountancy, Business Studies, Economics, Marketing, History, Political Science, Geography, Psychology and Sociology. Each case links to its topic page or Daily Board 20 subject set.</p>
          <p><a href="/topics" class="text-[#1e3a8a] font-bold underline text-sm">See all 20 board exam topics</a> · <a href="/daily-board-20" class="text-[#1e3a8a] font-bold underline text-sm">Daily Board 20 - 20 important questions per subject every day</a></p>
        </section>
      </article>
    `)
};


const DAILY_BOARD_PAGE = (() => {
  const daily = getDailyBoard20(istDateKey());
  const combos = Object.entries(DAILY_SUBJECTS).flatMap(([cls, subjects]) =>
    subjects.map((subject) => ({ cls, subject, url: dailySelectionUrl(cls, subject) }))
  );
  const faqs = [
    { q: 'What is Daily Board 20?', a: 'Select your class (10 or 12) and subject, and get 20 important and expected-type CBSE board questions for that subject every day. Class 10 subjects: Mathematics, Science, English, Social Science, Hindi and Information Technology. Class 12 subjects cover Science (Physics, Chemistry, Biology, Mathematics), Commerce (Accountancy, Business Studies, Economics), Humanities (History, Political Science, Geography, Psychology, Sociology) and language/skill subjects (English, Hindi, Physical Education, Marketing). Questions are grouped by marks (1 to 5) with a time budget and a hidden answer skeleton for each.' },
    { q: 'Is it 20 questions per subject or 20 mixed questions?', a: '20 per class per subject. A Class 10 Science student and a Class 12 Physics student each get their own full set of 20 for their subject. Switch class or subject any time on the page - each set rotates daily on the India (IST) date, so every student of the same class and subject sees the same 20 on the same day.' },
    { q: 'Are these 20 questions guaranteed to come in the board exam?', a: 'No. Nobody can guarantee board questions. These are original important and expected-type practice questions based on CBSE syllabus topics, grouped by marks so you train the question types and time budgets the paper uses. Always verify concepts with your textbook, teacher and the current CBSE sample paper.' },
    { q: 'Can I do Daily Board 20 without signing up or paying?', a: 'Yes. It is free as guest with no login. Your daily streak and tick marks are saved only on your own device. Rewards in the main challenges are badges and points inside the app - no cash payment.' },
    { q: 'How long should the full Daily Board 20 take?', a: `The 20 questions carry ${daily.totalMarks} marks in total. At board pace the full set budget is about ${daily.totalBudgetMinutes} minutes. Attempt each question inside its marks budget, then open the answer skeleton and check your value points.` }
  ];
  const groupsHtml = daily.groups.map((group) => `
          <h3 class="text-base font-extrabold text-[#0f172a] pt-2">${group.marks}-mark questions (${group.items.length}) - target ${esc(group.budget)} each</h3>
          ${group.items.map((item) => `
          <div class="border border-[#e4dcc4] rounded-xl p-4 space-y-2">
            <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">CBSE Class ${item.classLevel} · ${esc(item.subject)} · ${esc(item.topic)} · ${esc(item.type)} · ${item.marks} mark${item.marks > 1 ? 's' : ''}</p>
            <p class="text-sm font-bold text-[#0f172a]">${esc(item.q)}</p>
            <details><summary class="text-xs font-bold text-[#1e3a8a] cursor-pointer">Show answer skeleton (value points) - attempt first</summary>
            <p class="text-sm text-[#334155] mt-1">${esc(item.skeleton)}</p></details>
            <p class="text-xs"><a href="${item.challengeUrl}" class="text-[#1e3a8a] font-bold underline">Timed guest challenge: ${esc(item.topic)}</a> · <a href="${item.topicUrl}" class="text-[#1e3a8a] font-bold underline">Revise full topic</a></p>
          </div>`).join('')}`).join('');
  const combosHtml = combos.map((c) =>
    `<a href="${c.url}" class="inline-block px-4 py-2.5 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] font-extrabold text-sm no-underline">Class ${c.cls} ${esc(c.subject)} - 20 today</a>`
  ).join(' ');
  const poolCounts = dailyPoolCounts();
  const totalPool = Object.values(poolCounts).reduce((sum, n) => sum + n, 0);
  const coverageHtml = Object.keys(DAILY_STREAMS).map((cls) => `
          <h3 class="text-base font-extrabold text-[#0f172a] pt-2">Class ${cls} - ${DAILY_SUBJECTS[cls].length} subjects in Daily Board 20</h3>
          ${DAILY_STREAMS[cls].map((stream) => `
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">${esc(stream.label)}</p>
          <p class="flex flex-wrap gap-2">${stream.subjects.map((subject) => `<a href="${dailySelectionUrl(cls, subject)}" class="inline-block px-3 py-1.5 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] font-bold text-xs no-underline">${esc(subject)} · ${poolCounts[`${cls} ${subject}`] || 0} Qs</a>`).join(' ')}</p>`).join('')}
          <p class="text-xs text-[#475569]"><strong>Not in Daily Board 20 yet (Class ${cls}):</strong> ${DAILY_COVERAGE_GAPS[cls].map(esc).join(', ')}. Subjects are added only when a full board-pattern question bank with answer skeletons is ready - no fake coverage.</p>`).join('');
  return {
    path: '/daily-board-20',
    outputFile: 'daily-board-20.html',
    title: 'Daily Board 20 - 20 Important CBSE Questions Per Subject Every Day | ScholarEarn',
    description: 'Daily Board 20: select Class 10 or 12 and your subject - core, Hindi, Information Technology, Science, Commerce and Humanities streams, Physical Education and Marketing - and get 20 important CBSE questions for that subject every day, grouped by marks with answer skeletons and time budgets.',
    h1: 'Daily Board 20 - 20 Important Questions Per Subject Every Day',
    changefreq: 'daily',
    priority: '0.95',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'LearningResource', name: 'Daily Board 20', url: `${SITE_ORIGIN}/daily-board-20`, about: 'Daily rotating 20 important CBSE board questions per class and subject, Classes 10 and 12', inLanguage: 'en', isAccessibleForFree: true, provider: { '@type': 'Organization', name: 'ScholarEarn', url: SITE_ORIGIN } },
        { '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Daily Board 20', item: `${SITE_ORIGIN}/daily-board-20` }
        ] }
      ]
    },
    bodyHtml: wrapPageHtml(`
      <article class="space-y-6">
        <div class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">CBSE Classes 10 and 12 · 20 Per Subject · New Set Every Day (IST)</p>
          <h1 class="text-2xl md:text-4xl font-extrabold text-[#1e3a8a]">Daily Board 20 - 20 Important Questions Per Subject Every Day</h1>
          <p class="text-sm md:text-base text-[#334155] leading-relaxed">Know it? Answer it faster in the exam. Select your class and subject - Class 10 Mathematics, Science, English, Social Science, Hindi or Information Technology; Class 12 Science, Commerce and Humanities stream subjects plus English, Hindi, Physical Education and Marketing - and get a fresh set of 20 important and expected-type questions for that subject every day, grouped by marks with a time budget and hidden answer skeleton for each question.</p>
          <p class="flex flex-wrap gap-2">${combosHtml}</p>
          <p class="text-sm text-[#334155]">Attempt each question inside its budget, open the skeleton, tick it done and keep your daily streak on this device. Share your subject set with a friend on WhatsApp and compare streaks.</p>
          <p class="text-xs text-[#475569]">Free as guest, no login. Original practice questions based on CBSE syllabus topics - not copied board questions, not guaranteed in any exam. The live page always shows the current India-date set for your class and subject; it rotates at midnight IST. Below is today's Class ${daily.classLevel} ${esc(daily.subject)} set as an example.</p>
        </div>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Board Coverage - ${combos.length} Class-Subject Sets, ${totalPool} Questions</h2>
          <p class="text-sm text-[#334155]">Class 10 core subjects, Hindi and Information Technology; Class 12 Science, Commerce and Humanities streams plus English, Hindi, Physical Education and Marketing. Every subject gets its own Daily Board 20 (6x1 + 4x2 + 4x3 + 3x4 + 3x5 marks) with answer skeletons. Original important / expected-type practice based on the CBSE syllabus - not copied board or publisher questions, not guaranteed in any exam. Case-study and competency practice for stream subjects is in <a href="/case-study" class="text-[#1e3a8a] font-bold underline">Case-Study Speed Mode</a>.</p>
          ${coverageHtml}
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Today's Class ${daily.classLevel} ${esc(daily.subject)} Daily Board 20 by Marks</h2>
          <p class="text-xs text-[#475569]">${daily.totalMarks} marks in total, about ${daily.totalBudgetMinutes} minutes at board pace. One value point per mark - plan fast, write only what earns marks.</p>
          ${groupsHtml}
        </section>
        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Frequently Asked Questions</h2>
          ${faqs.map((f) => `<div class="space-y-1"><h3 class="text-sm font-bold text-[#0f172a]">${esc(f.q)}</h3><p class="text-sm text-[#334155]">${esc(f.a)}</p></div>`).join('')}
          <p class="flex flex-wrap gap-2"><a href="/topics" class="inline-block px-5 py-3 rounded-xl bg-[#2563eb] text-white font-extrabold text-sm no-underline">All 20 Board Topics</a> <a href="/case-study" class="inline-block px-5 py-3 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] font-extrabold text-sm no-underline">Case-Study Speed Mode</a></p>
        </section>
      </article>
    `)
  };
})();


export const SEO_PAGES = [
  {
    path: '/',
    outputFile: 'index.html',
    title: 'ScholarEarn | Know It? Answer It Faster in the Exam',
    description:
      'Timed topic challenges for Classes 6-12 students. Pick your board, class and topic, beat the timer, clear Levels 1-5, see weak areas, and earn badges - not cash. Play as guest.',
    h1: 'Know it? Answer it faster in the exam.',
    changefreq: 'daily',
    priority: '1.0',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'ScholarEarn',
      url: 'https://scholarearn.com/',
      description:
        'Timed topic challenges for Classes 6-12 students. Pick your board, class and topic, beat the timer, clear Levels 1-5, see weak areas, and earn badges - not cash. Play as guest.',
      applicationCategory: 'EducationApplication',
      operatingSystem: 'All',
      author: {
        '@type': 'Organization',
        name: 'ScholarEarn',
        email: 'support@scholarearn.com'
      }
    },
    bodyHtml: wrapPageHtml(`
      <section class="text-center space-y-4">
        <p class="text-xs font-extrabold uppercase tracking-widest text-amber-300">TIMED TOPIC CHALLENGES</p>
        <h1 class="text-3xl md:text-5xl font-extrabold text-white tracking-tight">Know it? Answer it faster in the exam.</h1>
        <p class="text-sm md:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
          Pick your exam topic. Beat the timer, clear levels, and earn badges. Train accuracy and speed together, so known answers do not cost you exam time.
        </p>
        <p class="text-xs text-slate-300 font-semibold">Play as Guest · Continue with Google to save levels</p>
        <p class="text-xs text-slate-300">Instant score • Weak topics • Next level</p>
        <p class="text-xs text-slate-300">Free to try. Login only to save progress.</p>
        <p class="text-xs text-amber-200 font-semibold">Rewards are badges and points inside the app. No cash payment.</p>
      </section>

      <section aria-label="Try one sample timed question" class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
        <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Try One Now · 30-second sample</p>
        <h2 class="text-base font-extrabold text-[#1e3a8a]">Level 1 · Plot Structure and Narrative</h2>
        <p class="text-xs text-[#475569]">Full 5-question rounds default to 45s per question.</p>
        <p class="text-sm font-bold text-[#0f172a]">
          In classical narrative structure, which event directly disrupts the protagonist’s ordinary world and launches the central conflict?
        </p>
        <ol class="list-disc pl-5 text-sm space-y-1 text-[#334155]">
          <li>A. The inciting incident</li>
          <li>B. The denouement</li>
          <li>C. The falling action</li>
          <li>D. The epilogue</li>
        </ol>
        <p class="text-xs text-[#475569]">
          Answer this 30-second sample to get immediate accuracy and speed feedback. Full rounds default to 45s per question.
          <a href="/topics/plot-structure-and-narrative" class="text-[#1e3a8a] font-bold underline">Read the Plot Structure and Narrative guide</a>.
        </p>
      </section>

      <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
        <h2 class="text-lg font-extrabold text-[#1e3a8a]">Choose Your Challenge</h2>
        <p class="text-sm text-[#334155]">
          Made first for Classes 6-12: pick your board and class, enter your Subject and Topic, and play a timed 5-question round. Personal Study, College, and Competitive Exam options are also available.
        </p>
        <p class="text-xs text-[#475569]">
          Pass threshold: 3/5 correct to unlock next level. View instant score, average response time, weak topics, and share a challenge link with a friend.
        </p>
      </section>
      <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
        <h2 class="text-lg font-extrabold text-[#1e3a8a]">Trending CBSE Board Exam Topics - 20 Important Questions Each</h2>
        <ul class="space-y-2 text-sm">${BOARD_TOPICS.slice(0, 8).map((t) => `<li><a href="/topics/${t.slug}" class="text-[#1e3a8a] font-bold underline">CBSE Class ${t.classLevel} ${esc(t.subject)} - ${esc(t.topic)}</a></li>`).join('')}</ul>
        <p><a href="/topics" class="text-[#1e3a8a] font-bold underline text-sm">See all 20 board exam topics</a></p>
      </section>
    `)
  },
  {
    path: '/topics/plot-structure-and-narrative',
    outputFile: 'topics/plot-structure-and-narrative.html',
    title: 'Plot Structure and Narrative Timed Practice | ScholarEarn',
    description:
      'Practice Plot Structure and Narrative with timed 5-question rounds on ScholarEarn. Cover exposition, inciting incident, rising action, climax, and resolution.',
    h1: 'Plot Structure and Narrative Timed Practice',
    changefreq: 'weekly',
    priority: '0.9',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      name: 'Plot Structure and Narrative Timed Practice',
      url: 'https://scholarearn.com/topics/plot-structure-and-narrative',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Can I try Plot Structure and Narrative without signing up or paying?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Free to try. Login only to save progress. Guests can complete challenges right away, and progress is stored locally in your browser until you sign in with Google.'
          }
        },
        {
          '@type': 'Question',
          name: 'How many questions are in each level, and how do I unlock the next one?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Each challenge has 5 questions. Score at least 3/5 (60%) to unlock the next level, moving from Level 1 (Foundational) through Level 5 (Mastery).'
          }
        },
        {
          '@type': 'Question',
          name: 'How does the timer help with exam speed?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The quick home-page sample uses a 30-second timer. Full 5-question challenges default to 45 seconds per question (adjustable to 30s, 60s, or untimed in Advanced Options). Your result scores both accuracy and speed so you can see whether you were accurate and fast, accurate but slow, fast but inaccurate, or inaccurate and slow.'
          }
        },
        {
          '@type': 'Question',
          name: 'Are rewards paid in cash?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Rewards are badges and points inside the app. No cash payment.'
          }
        }
      ]
    },
    bodyHtml: wrapPageHtml(`
      <article class="space-y-6">
        <a href="/" class="text-xs font-bold text-sky-300 underline">← Back to Home</a>
        <div class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Personal Study · Creative Writing · Pilot Topic</p>
          <h1 class="text-2xl md:text-4xl font-extrabold text-[#1e3a8a]">Plot Structure and Narrative Timed Practice</h1>
          <p class="text-sm md:text-base text-[#334155] leading-relaxed">
            Know it? Answer it faster in the exam. Practice core narrative arc concepts—from exposition and the inciting incident to three-act pacing, midpoint reversals, foreshadowing, and climax—against a countdown timer.
          </p>
          <p class="text-xs text-[#475569]">45s default per question · Levels 1–5 (3/5 to unlock) · In-app badges only (no cash payout).</p>
          <p class="text-xs text-[#475569]">Free to try. Login only to save progress. Rewards are badges and points inside the app. No cash payment.</p>
        </div>

        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Core Concepts Covered</h2>
          <ul class="space-y-2 text-sm text-[#334155]">
            <li><strong>1. Exposition:</strong> Introduces the protagonist, setting, and ordinary world before disruption begins.</li>
            <li><strong>2. Inciting Incident:</strong> The catalyst that breaks the status quo and launches the central dramatic conflict.</li>
            <li><strong>3. Rising Action &amp; Midpoint:</strong> Escalating obstacles and a midpoint shift that turns reaction into focused action.</li>
            <li><strong>4. Climax:</strong> The peak of tension where the protagonist confronts the core conflict decisively.</li>
            <li><strong>5. Falling Action &amp; Resolution:</strong> Shows the immediate consequences of the climax and ties off the main arc.</li>
          </ul>
        </section>

        <section class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-3">
          <h2 class="text-lg font-extrabold text-[#1e3a8a]">Frequently Asked Questions</h2>
          <div class="space-y-3 text-sm text-[#334155]">
            <div>
              <h3 class="font-bold text-[#0f172a]">Can I try Plot Structure and Narrative without signing up or paying?</h3>
              <p>Yes. Free to try. Login only to save progress. Guests can complete challenges right away, and progress is stored locally in your browser until you sign in with Google.</p>
            </div>
            <div>
              <h3 class="font-bold text-[#0f172a]">How many questions are in each level, and how do I unlock the next one?</h3>
              <p>Each challenge has 5 questions. Score at least 3/5 (60%) to unlock the next level, moving from Level 1 (Foundational) through Level 5 (Mastery).</p>
            </div>
            <div>
              <h3 class="font-bold text-[#0f172a]">How does the timer help with exam speed?</h3>
              <p>The quick home-page sample uses a 30-second timer. Full 5-question challenges default to 45 seconds per question (adjustable to 30s, 60s, or untimed in Advanced Options). Your result scores both accuracy and speed so you can see whether you were accurate and fast, accurate but slow, fast but inaccurate, or inaccurate and slow.</p>
            </div>
            <div>
              <h3 class="font-bold text-[#0f172a]">Are rewards paid in cash?</h3>
              <p>No. Rewards are badges and points inside the app. No cash payment.</p>
            </div>
          </div>
        </section>
      </article>
    `)
  },
  {
    path: '/about',
    outputFile: 'about.html',
    title: 'About ScholarEarn | Timed Topic Challenges',
    description:
      'Learn how ScholarEarn helps students train accuracy and exam speed together through 5-question timed topic challenges, levels, and in-app badges.',
    h1: 'About ScholarEarn',
    changefreq: 'monthly',
    priority: '0.5',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About ScholarEarn',
      url: 'https://scholarearn.com/about',
      description:
        'Learn how ScholarEarn helps students train accuracy and exam speed together through 5-question timed topic challenges, levels, and in-app badges.'
    },
    bodyHtml: wrapPageHtml(`
      <article class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-4">
        <a href="/" class="text-xs font-bold text-[#1e3a8a] underline">← Back to Home</a>
        <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">About</p>
        <h1 class="text-2xl md:text-3xl font-extrabold text-[#1e3a8a]">About ScholarEarn</h1>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">What ScholarEarn Is</h2>
          <p class="text-sm text-[#334155]">ScholarEarn is a teacher-built timed topic challenge platform, created by L Samy, a teacher with 15+ years of experience. It is made first for Classes 6-12 students: choose your board, class, subject and topic, answer 5-question rounds against a timer, clear Levels 1-5, and earn badges and points inside the app. Earn badges, not cash - there is no cash payment.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Why Speed and Accuracy Together</h2>
          <p class="text-sm text-[#334155]">Many students know the topic but answer too slowly during exams. After each challenge, ScholarEarn shows instant accuracy, average response speed, and weak topics so you can focus your next round where it matters.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Contact</h2>
          <p class="text-sm text-[#334155]">Built by L Samy, teacher with 15+ years of experience. Questions, feedback, or data deletion requests can be sent to support@scholarearn.com.</p>
        </section>
      </article>
    `)
  },
  {
    path: '/privacy',
    outputFile: 'privacy.html',
    title: 'Privacy Policy | ScholarEarn',
    description:
      'Read how ScholarEarn handles guest local browser storage, optional Google sign-in via Firebase, submitted study notes, and Google Analytics events.',
    h1: 'Privacy Policy',
    changefreq: 'monthly',
    priority: '0.3',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Privacy Policy',
      url: 'https://scholarearn.com/privacy',
      description:
        'Read how ScholarEarn handles guest local browser storage, optional Google sign-in via Firebase, submitted study notes, and Google Analytics events.'
    },
    bodyHtml: wrapPageHtml(`
      <article class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-4">
        <a href="/" class="text-xs font-bold text-[#1e3a8a] underline">← Back to Home</a>
        <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Legal</p>
        <h1 class="text-2xl md:text-3xl font-extrabold text-[#1e3a8a]">Privacy Policy</h1>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Guest Mode &amp; Local Storage</h2>
          <p class="text-sm text-[#334155]">You can play as a guest without entering an email address. Guest scores, mistake ledger entries, and uploaded study notes are stored locally in your browser storage.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Optional Google Sign-In</h2>
          <p class="text-sm text-[#334155]">If you choose to continue with Google, your display name, email, and saved progress are synced using Firebase Authentication and Cloud Firestore so you can keep your unlocked levels across sessions.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Question Generation &amp; Analytics</h2>
          <p class="text-sm text-[#334155]">Topics and any study notes you select for a challenge are sent to the server and to AI providers (Google Gemini, with Groq as a fallback) solely to generate quiz questions. Do not paste personal details or passwords into study notes. Basic usage events are measured with Google Analytics. We do not sell personal data.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Children, Parents and Schools</h2>
          <p class="text-sm text-[#334155]">ScholarEarn is made for school students, mainly Classes 6-12. Students should use it with parent or school permission, as required under India's DPDP Act for children's data. Guest mode needs no email and keeps progress on the device.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Update Emails</h2>
          <p class="text-sm text-[#334155]">If you register with Google sign-in, we may occasionally email you about new ScholarEarn features and board-exam practice from support@scholarearn.com. Every update email has an unsubscribe link; unsubscribing stops update emails and does not delete your account or progress. We do not sell email addresses or send advertising for other companies.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Retention, Deletion and Export</h2>
          <p class="text-sm text-[#334155]">Guest data stays in your browser until you clear browser storage. Signed-in progress is kept while your account is active. To export or delete saved data, email support@scholarearn.com from your sign-in email address. Last updated: 31 December 2026.</p>
        </section>
      </article>
    `)
  },
  {
    path: '/terms',
    outputFile: 'terms.html',
    title: 'Terms of Use | ScholarEarn',
    description:
      'Review the ScholarEarn Terms of Use covering educational practice, user-submitted study notes, fair use of generation endpoints, and offline practice.',
    h1: 'Terms of Use',
    changefreq: 'monthly',
    priority: '0.3',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Terms of Use',
      url: 'https://scholarearn.com/terms',
      description:
        'Review the ScholarEarn Terms of Use covering educational practice, user-submitted study notes, fair use of generation endpoints, and offline practice.'
    },
    bodyHtml: wrapPageHtml(`
      <article class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-4">
        <a href="/" class="text-xs font-bold text-[#1e3a8a] underline">← Back to Home</a>
        <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Legal</p>
        <h1 class="text-2xl md:text-3xl font-extrabold text-[#1e3a8a]">Terms of Use</h1>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Educational Practice Only</h2>
          <p class="text-sm text-[#334155]">ScholarEarn provides timed practice challenges and study explanations for self-paced learning and classroom review. It does not guarantee specific examination scores or admissions outcomes.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Your Study Notes</h2>
          <p class="text-sm text-[#334155]">Only upload or paste study material that you have permission to use for personal or classroom study.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Fair Use &amp; Availability</h2>
          <p class="text-sm text-[#334155]">Please do not attempt to abuse automated generation endpoints. When live AI generation is temporarily unavailable, you can use the built-in Offline Practice Set.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">AI Questions Can Be Wrong</h2>
          <p class="text-sm text-[#334155]">Questions and explanations are generated with AI help and can sometimes be wrong. Verify important answers with your textbook, teacher, or official syllabus. ScholarEarn is practice support, not an official board or exam authority.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">Students, Parents and Schools</h2>
          <p class="text-sm text-[#334155]">Students, mainly Classes 6-12, should use ScholarEarn with parent or school permission. Rewards are badges and points inside the app only - no cash payment or prizes. Last updated: 31 December 2026.</p>
        </section>
      </article>
    `)
  },
  {
    path: '/rewards',
    outputFile: 'rewards.html',
    title: 'Rewards Rules | ScholarEarn',
    description:
      'ScholarEarn rewards are badges and points inside the app with no cash payment. See how points, levels, and milestone badges are earned.',
    h1: 'Rewards Rules: In-App Badges and Points Only',
    changefreq: 'monthly',
    priority: '0.4',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Rewards Rules',
      url: 'https://scholarearn.com/rewards',
      description:
        'ScholarEarn rewards are badges and points inside the app with no cash payment. See how points, levels, and milestone badges are earned.'
    },
    bodyHtml: wrapPageHtml(`
      <article class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-4">
        <a href="/" class="text-xs font-bold text-[#1e3a8a] underline">← Back to Home</a>
        <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Rewards Rules</p>
        <h1 class="text-2xl md:text-3xl font-extrabold text-[#1e3a8a]">Rewards Rules: In-App Badges and Points Only</h1>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">No Cash Payment</h2>
          <p class="text-sm text-[#334155]">Rewards are badges and points inside the app. No cash payment. Points and badges cannot be exchanged, redeemed, or transferred for money or monetary prizes.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">How Points Work</h2>
          <p class="text-sm text-[#334155]">In individual timed challenges, each correct answer earns 10 points inside the app (up to 50 points per 5-question round). Classroom battle rounds award 30 participation points to the session record.</p>
        </section>
        <section class="space-y-1">
          <h2 class="text-base font-extrabold text-[#0f172a]">How Levels and Badges Unlock</h2>
          <p class="text-sm text-[#334155]">Score at least 3/5 correct answers (60%) in a challenge to unlock the next level. There are five levels in total - Level 1 through Level 5, and Level 5 is the highest level. Points and badges stay inside the app.</p>
        </section>
      </article>
    `)
  },
  TOPICS_INDEX_PAGE,
  CASE_STUDY_PAGE,
  DAILY_BOARD_PAGE,
  ...BOARD_TOPIC_PAGES
];

export const normalizePathname = (pathname) => {
  if (!pathname) return '/';
  const clean = pathname.split('?')[0].split('#')[0];
  const trimmed = clean.replace(/\/+$/, '');
  return trimmed || '/';
};

export const getSeoPageByPath = (pathname) => {
  const normalized = normalizePathname(pathname);
  return SEO_PAGES.find((page) => page.path === normalized) || null;
};

export const hasNonIndexableQuery = (search) => {
  if (!search) return false;
  const raw = search.startsWith('?') ? search.slice(1) : search;
  if (!raw) return false;
  const params = new URLSearchParams(raw);
  return NON_INDEXABLE_QUERY_KEYS.some((key) => params.has(key));
};

export const isIndexableRequest = (pathname, search = '') => {
  const page = getSeoPageByPath(pathname);
  if (!page) return false;
  if (hasNonIndexableQuery(search)) return false;
  return true;
};

const escapeHtmlAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const escapeHtmlText = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const renderSeoHtml = (templateHtml, pathname, search = '') => {
  const matched = getSeoPageByPath(pathname);
  const page = matched || SEO_PAGES[0];
  const canonical = `${SITE_ORIGIN}${page.path}`;
  const robots = isIndexableRequest(pathname, search) ? 'index, follow' : 'noindex, follow';
  const safeTitle = escapeHtmlText(page.title);
  const safeTitleAttr = escapeHtmlAttr(page.title);
  const safeDescAttr = escapeHtmlAttr(page.description);
  const safeCanonical = escapeHtmlAttr(canonical);
  const jsonLdString = JSON.stringify(page.jsonLd, null, 2).replace(/</g, '\\u003c');

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="robots" content="${robots}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    () => `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:title" content="${safeTitleAttr}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="twitter:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="twitter:title" content="${safeTitleAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="twitter:description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    () => `<script type="application/ld+json">\n${jsonLdString}\n    </script>`
  );
  html = html.replace(
    /<!--APP_HTML_START-->[\s\S]*?<!--APP_HTML_END-->/,
    () => `<!--APP_HTML_START-->${page.bodyHtml}<!--APP_HTML_END-->`
  );

  return html;
};

export const NOT_FOUND_META = {
  title: 'Page Not Found | ScholarEarn',
  description:
    'The page you requested could not be found on ScholarEarn. Return home or open a timed topic challenge.'
};

export const renderNotFoundHtml = (templateHtml, requestedPath = '/404') => {
  const safePath = escapeHtmlText(String(requestedPath || '/404').slice(0, 200));
  const safeTitle = escapeHtmlText(NOT_FOUND_META.title);
  const safeTitleAttr = escapeHtmlAttr(NOT_FOUND_META.title);
  const safeDescAttr = escapeHtmlAttr(NOT_FOUND_META.description);

  const bodyHtml = wrapPageHtml(`
      <article class="bg-[#faf6eb] text-[#1e293b] border border-[#e4dcc4] rounded-2xl p-6 space-y-4 text-center">
        <p class="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">Error 404</p>
        <h1 class="text-2xl md:text-3xl font-extrabold text-[#1e3a8a]">Page Not Found</h1>
        <p class="text-sm text-[#334155]">We could not find <code class="font-mono text-xs bg-[#e4dcc4]/60 px-1.5 py-0.5 rounded">${safePath}</code> on ScholarEarn.</p>
        <div class="flex flex-wrap justify-center gap-3 pt-2 text-xs font-bold">
          <a href="/" class="px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white no-underline">Back to Home</a>
          <a href="/topics/plot-structure-and-narrative" class="px-4 py-2.5 rounded-xl border border-[#1e3a8a] text-[#1e3a8a] no-underline">Open Pilot Topic Guide</a>
        </div>
      </article>
  `);

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="robots" content="noindex, follow" />`
  );
  // Omit canonical link on HTTP 404 pages per Google Search guidelines
  html = html.replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, '');
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:title" content="${safeTitleAttr}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="twitter:title" content="${safeTitleAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="twitter:description" content="${safeDescAttr}" />`
  );
  html = html.replace(/\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i, '');
  html = html.replace(
    /<!--APP_HTML_START-->[\s\S]*?<!--APP_HTML_END-->/,
    () => `<!--APP_HTML_START-->${bodyHtml}<!--APP_HTML_END-->`
  );

  return html;
};

export const buildSitemapXml = () => {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = SEO_PAGES.map(
    (page) => `  <url>
    <loc>${SITE_ORIGIN}${page.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
};
