import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEO_PAGES, renderSeoHtml, renderNotFoundHtml, buildSitemapXml } from '../lib/seoPages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('Missing dist/index.html. Run vite build before prerender-seo.mjs.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templatePath, 'utf-8');

for (const page of SEO_PAGES) {
  const rendered = renderSeoHtml(templateHtml, page.path);
  const outPath = path.join(distDir, page.outputFile);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, rendered, 'utf-8');
  console.log(`Prerendered ${page.path} -> dist/${page.outputFile}`);
}

const notFoundHtml = renderNotFoundHtml(templateHtml, '/404');
fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf-8');
console.log('Prerendered 404 -> dist/404.html');

const sitemapXml = buildSitemapXml();
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
console.log('Synced dist/sitemap.xml');
