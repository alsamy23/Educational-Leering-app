// Validates SEO board subject pages: one prerendered indexable page per
// Daily Board 20 class + subject (22) plus the /board hub, unique meta,
// honest predicted wording, top questions from the daily pool with hidden
// answer skeletons, CTAs, internal links, sitemap and rendered HTML meta.
import fs from 'node:fs';
import {
  BOARD_SUBJECT_PAGES,
  CBSE_PYQ_ARCHIVE_URL,
  SEO_PAGES,
  boardSubjectPath,
  buildSitemapXml,
  getSeoPageByPath,
  isIndexableRequest,
  renderSeoHtml
} from '../lib/seoPages.js';
import { DAILY_POOL, DAILY_SUBJECTS, dailySelectionUrl } from '../lib/dailyBoard20.js';
import { CASE_SETS } from '../lib/caseStudy.js';

let failures = 0;
const check = (cond, msg) => {
  if (!cond) { failures += 1; console.error('FAIL:', msg); }
};
const count = (haystack, needle) => haystack.split(needle).length - 1;

// Coverage: exactly the 22 Daily subjects, clean unique routes.
const expected = Object.entries(DAILY_SUBJECTS).flatMap(([cls, subjects]) =>
  subjects.map((subject) => ({ cls, subject, path: boardSubjectPath(cls, subject) }))
);
check(expected.length === 22, `expected 22 daily subjects, got ${expected.length}`);
check(BOARD_SUBJECT_PAGES.length === 22, `BOARD_SUBJECT_PAGES ${BOARD_SUBJECT_PAGES.length} != 22`);
check(boardSubjectPath('10', 'Hindi') === '/board/class-10-hindi', 'hindi route');
check(boardSubjectPath('12', 'Marketing') === '/board/class-12-marketing', 'marketing route');
check(boardSubjectPath('12', 'Physical Education') === '/board/class-12-physical-education', 'PE route');
check(boardSubjectPath('10', 'Information Technology') === '/board/class-10-information-technology', 'IT route');
const paths = SEO_PAGES.map((p) => p.path);
check(new Set(paths).size === paths.length, 'duplicate SEO paths');
check(Boolean(getSeoPageByPath('/board')), '/board hub missing');
for (const { path } of expected) {
  check(Boolean(getSeoPageByPath(path)), `missing page ${path}`);
  check(isIndexableRequest(path), `${path} not indexable`);
  check(!isIndexableRequest(path, '?topic=x'), `${path}?topic should be noindex`);
}

// Unique title / description / H1 across every SEO page.
for (const key of ['title', 'description', 'h1']) {
  const values = SEO_PAGES.map((p) => p[key]);
  check(new Set(values).size === values.length, `duplicate SEO ${key}`);
}

for (const { cls, subject, path } of expected) {
  const page = getSeoPageByPath(path);
  const html = page.bodyHtml;
  check(page.outputFile === `board/${path.split('/').pop()}.html`, `${path} outputFile ${page.outputFile}`);
  check(page.title.includes(`Class ${cls} ${subject}`) && page.title.includes('2027'), `${path} title`);
  check(page.h1.includes('Predicted Questions 2027'), `${path} h1`);
  check(count(html, '<h1') === 1, `${path} should have exactly one H1`);
  // Honest predicted wording, never guaranteed/leaked claims.
  check(/not guaranteed/i.test(html) && /not leaked|never guaranteed/i.test(html), `${path} honest wording`);
  check(!/guaranteed questions|leaked paper|100% (will|sure)/i.test(html.replace(/never guaranteed|not guaranteed|promising guaranteed/gi, '')), `${path} must not promise guaranteed questions`);
  // Pattern / competency note + time budget table.
  check(html.includes('Paper Pattern and Competency Questions'), `${path} pattern section`);
  check(html.includes('Time budget') && html.includes('marks per minute'), `${path} time budget`);
  // Top 10 questions from the daily pool: 2 per marks tier, details/summary skeletons.
  check(count(html, '<details>') === 10, `${path} expected 10 answer skeletons, got ${count(html, '<details>')}`);
  check(count(html, 'Show answer skeleton') === 10, `${path} skeleton summaries`);
  for (const marks of [5, 4, 3, 2, 1]) {
    check(html.includes(`${marks}-mark predicted questions`), `${path} missing ${marks}-mark group`);
  }
  const pool = DAILY_POOL.filter((i) => i.classLevel === cls && i.subject === subject);
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shown = pool.filter((i) => html.includes(esc(i.q)));
  check(shown.length === 10, `${path} shows ${shown.length} pool questions, expected 10`);
  check(new Set(shown.map((i) => i.q)).size === 10, `${path} duplicate shown questions`);
  for (const marks of [5, 4, 3, 2, 1]) {
    check(shown.filter((i) => i.marks === marks).length === 2, `${path} ${marks}-mark shown != 2`);
  }
  check(shown.every((i) => html.includes(esc(i.skeleton))), `${path} skeleton missing for a shown question`);
  // CTAs: Daily deep link (timer), WhatsApp share, official CBSE PYQ archive.
  check(html.includes(`href="${dailySelectionUrl(cls, subject)}"`), `${path} daily deep link`);
  check(html.includes('https://wa.me/?text=') && html.includes(encodeURIComponent(`https://scholarearn.com${path}`)), `${path} WhatsApp share`);
  check(html.includes(CBSE_PYQ_ARCHIVE_URL) && CBSE_PYQ_ARCHIVE_URL.startsWith('https://www.cbse.gov.in/'), `${path} CBSE archive link`);
  // Case-Study CTA only where a case set exists for this subject.
  const hasCase = CASE_SETS.some((c) => c.classLevel === cls && c.subject === subject);
  check(html.includes('/case-study') === hasCase, `${path} case-study link presence (hasCase=${hasCase})`);
  // Internal links: hub, topics, related subjects.
  check(html.includes('href="/board"') && html.includes('href="/topics"'), `${path} hub/topics links`);
  const related = [...html.matchAll(/href="(\/board\/class-[^"]+)"/g)].map((m) => m[1]);
  check(related.length >= 4 && !related.includes(path), `${path} related subject links ${related.length}`);
  // JSON-LD: LearningResource + FAQ + Breadcrumb with canonical URL.
  const graph = page.jsonLd['@graph'] || [];
  check(graph.some((n) => n['@type'] === 'LearningResource' && n.url === `https://scholarearn.com${path}`), `${path} JSON-LD LearningResource`);
  check(graph.some((n) => n['@type'] === 'FAQPage' && n.mainEntity.length >= 3), `${path} JSON-LD FAQ`);
  check(graph.some((n) => n['@type'] === 'BreadcrumbList'), `${path} JSON-LD breadcrumb`);
}

// Hub + topics index + daily page internal links to subject pages.
const hub = getSeoPageByPath('/board');
for (const { path } of expected) check(hub.bodyHtml.includes(`href="${path}"`), `hub missing ${path}`);
const topicsIndex = getSeoPageByPath('/topics');
for (const { path } of expected) check(topicsIndex.bodyHtml.includes(`href="${path}"`), `topics index missing ${path}`);
check(getSeoPageByPath('/daily-board-20').bodyHtml.includes('href="/board"'), 'daily page missing /board link');
// Topic pages link back to their subject page where one exists.
check(getSeoPageByPath('/topics/cbse-class-10-science-electricity').bodyHtml.includes('href="/board/class-10-science"'), 'topic page missing subject link');
check(getSeoPageByPath('/topics/cbse-class-12-physical-education-biomechanics').bodyHtml.includes('href="/board/class-12-physical-education"'), 'PE topic missing subject link');

// Sitemap: every subject page + hub, count matches SEO_PAGES.
const sitemap = buildSitemapXml();
check((sitemap.match(/<loc>/g) || []).length === SEO_PAGES.length, 'sitemap count != SEO_PAGES');
for (const { path } of expected) check(sitemap.includes(`<loc>https://scholarearn.com${path}</loc>`), `sitemap missing ${path}`);
check(sitemap.includes('<loc>https://scholarearn.com/board</loc>'), 'sitemap missing hub');

// Rendered HTML: unique canonical/OG/robots/JSON-LD per page.
const template = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf-8');
for (const { cls, subject, path } of [expected[4], expected[21], expected[0]]) {
  const rendered = renderSeoHtml(template, path);
  check(rendered.includes(`<link rel="canonical" href="https://scholarearn.com${path}"`), `${path} canonical`);
  check(rendered.includes(`<meta property="og:url" content="https://scholarearn.com${path}"`), `${path} og:url`);
  check(rendered.includes('<meta name="robots" content="index, follow"'), `${path} robots index`);
  check(rendered.includes(`Class ${cls} ${subject} Predicted Questions 2027`), `${path} rendered title/h1`);
  check(rendered.includes('application/ld+json') && rendered.includes('FAQPage'), `${path} rendered JSON-LD`);
  check(count(rendered, '<h1') >= 1, `${path} rendered h1`);
}
// Inline indexability guard in index.html must not flip /board pages to noindex.
check(template.includes("'/board'") && template.includes("norm.indexOf('/board/') === 0"), 'index.html guard missing /board');
// vercel.json cache headers for board routes; cleanUrls serves prerendered files.
const vercel = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf-8'));
check(vercel.cleanUrls === true, 'vercel cleanUrls');
check(vercel.headers.some((h) => h.source === '/board/:path*'), 'vercel /board/:path* header');
check(vercel.headers.some((h) => h.source.includes('daily-board-20|board')), 'vercel /board header');

if (failures) {
  console.error(`test-board-subject-seo: ${failures} failure(s)`);
  process.exit(1);
}
console.log(`test-board-subject-seo: OK - 22 subject pages + hub, ${SEO_PAGES.length} SEO pages/sitemap URLs, unique meta, honest wording, top-10 pool questions, CTAs, internal links`);
