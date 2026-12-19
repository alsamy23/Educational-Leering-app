import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleHealth, handleGenerateQuestions, handleGenerateSpeech } from './api/_lib/quizService.js';
import {
  buildSitemapXml,
  getSeoPageByPath,
  isIndexableRequest,
  renderNotFoundHtml,
  renderSeoHtml
} from './lib/seoPages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const resolvePort = (): number => {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' && argv[i + 1]) {
      const p = Number(argv[i + 1]);
      if (Number.isFinite(p) && p > 0) return p;
    } else if (arg.startsWith('--port=')) {
      const p = Number(arg.slice('--port='.length));
      if (Number.isFinite(p) && p > 0) return p;
    }
  }
  return Number(process.env.PORT) || 3000;
};

const extractSearch = (originalUrl: string): string => {
  const idx = originalUrl.indexOf('?');
  return idx >= 0 ? originalUrl.slice(idx) : '';
};

const PORT = resolvePort();
const IS_PROD = process.env.NODE_ENV === 'production';

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (req: Request, res: Response) => {
    void handleHealth(req, res);
  });

  app.post('/api/generate-questions', (req: Request, res: Response) => {
    void handleGenerateQuestions(req, res);
  });

  app.post('/api/generate-speech', (req: Request, res: Response) => {
    void handleGenerateSpeech(req, res);
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.send(buildSitemapXml());
  });

  // Redirect .html canonical URLs (e.g. /about.html -> /about) to match Vercel cleanUrls: true,
  // while keeping Google site-verification files reachable at their exact filename.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      req.path.endsWith('.html') &&
      !/^\/google[a-z0-9]+\.html$/i.test(req.path)
    ) {
      const stripped = req.path === '/index.html' ? '/' : req.path.slice(0, -'.html'.length);
      if (getSeoPageByPath(stripped)) {
        const search = extractSearch(req.originalUrl);
        res.redirect(308, `${stripped}${search}`);
        return;
      }
    }
    next();
  });

  // Redirect trailing slashes on canonical non-root routes to match Vercel trailingSlash: false
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && req.path.length > 1 && req.path.endsWith('/')) {
      const trimmed = req.path.replace(/\/+$/, '');
      if (getSeoPageByPath(trimmed)) {
        const search = extractSearch(req.originalUrl);
        res.redirect(308, `${trimmed}${search}`);
        return;
      }
    }
    next();
  });

  const sendHtmlResponse = (req: Request, res: Response, templateHtml: string) => {
    const search = extractSearch(req.originalUrl);
    const matched = getSeoPageByPath(req.path);
    if (!matched) {
      const html = renderNotFoundHtml(templateHtml, req.path);
      res.status(404);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.setHeader('X-Robots-Tag', 'noindex, follow');
      res.send(html);
      return;
    }
    const html = renderSeoHtml(templateHtml, req.path, search);
    const indexable = isIndexableRequest(req.path, search);
    res.status(200);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    if (!indexable) {
      res.setHeader('X-Robots-Tag', 'noindex, follow');
    }
    res.send(html);
  };

  const serveStaticDist = () => {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath, { index: false }));
    app.get('/{*splat}', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      try {
        const templateHtml = fs.readFileSync(distIndexPath, 'utf-8');
        sendHtmlResponse(req, res, templateHtml);
      } catch {
        res.status(500).send('Application build not found.');
      }
    });
  };

  if (!IS_PROD) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: false
        },
        appType: 'custom'
      });
      app.use(vite.middlewares);
      app.get('/{*splat}', async (req: Request, res: Response, next: NextFunction) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Not found' });
          return;
        }
        try {
          const indexPath = path.resolve(__dirname, 'index.html');
          const rawTemplate = fs.readFileSync(indexPath, 'utf-8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
          sendHtmlResponse(req, res, transformed);
        } catch (err) {
          vite.ssrFixStacktrace(err as Error);
          next(err);
        }
      });
    } catch {
      serveStaticDist();
    }
  } else {
    serveStaticDist();
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScholarEarn server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

createApp();
