// Rate-limit + guard tests for /api/generate-questions (no AI calls made:
// every case is rejected by a guard before generation starts).
import assert from 'node:assert';
import { handleGenerateQuestions, checkRateLimit, MAX_SOURCE_CHARS } from '../api/_lib/quizService.js';

const mockRes = () => ({
  statusCode: 0, headers: {}, body: '',
  setHeader(k, v) { this.headers[k] = v; },
  end(b) { this.body = b || ''; },
  write() {}, flushHeaders() {},
});
const req = (body, headers = {}) => ({
  method: 'POST', body, headers: { host: 'scholarearn.com', ...headers },
  socket: { remoteAddress: '203.0.113.9' },
});

// 1. checkRateLimit unit behaviour
const limits = [{ windowMs: 60_000, max: 2 }];
assert.equal(checkRateLimit('test:a', limits, 1000).allowed, true);
assert.equal(checkRateLimit('test:a', limits, 2000).allowed, true);
const blocked = checkRateLimit('test:a', limits, 3000);
assert.equal(blocked.allowed, false);
assert.ok(blocked.retryAfterSec > 0 && blocked.retryAfterSec <= 60);
assert.equal(checkRateLimit('test:a', limits, 1000 + 60_001).allowed, true, 'window slides');

// 2. Cross-site origin rejected
let res = mockRes();
await handleGenerateQuestions(req({ topicOverride: 'Light' }, { origin: 'https://evil.example' }), res);
assert.equal(res.statusCode, 403);
assert.match(res.body, /CROSS_SITE/);

// 3. Oversized source rejected with honest cap message
res = mockRes();
await handleGenerateQuestions(req({ sourceMaterial: 'x'.repeat(MAX_SOURCE_CHARS + 1) }), res);
assert.equal(res.statusCode, 413);
assert.match(res.body, /SOURCE_TOO_LARGE/);
assert.match(res.body, /20,000/);

// 4. Device burst: 4/min allowed to guard stage, 5th is 429.
// Use oversized-source-free minimal bodies but stop before AI by making
// the first 4 cross-site? No — rate check runs after origin/source, so
// use same-origin requests; generation would start for allowed ones.
// Instead verify burst via checkRateLimit with production-shaped limits.
const deviceLimits = [
  { windowMs: 60_000, max: 4 },
  { windowMs: 3_600_000, max: 30 },
  { windowMs: 86_400_000, max: 100 },
];
for (let i = 0; i < 4; i++) assert.equal(checkRateLimit('test:dev', deviceLimits, 5000 + i).allowed, true);
assert.equal(checkRateLimit('test:dev', deviceLimits, 6000).allowed, false, '5th in a minute blocked');
assert.equal(checkRateLimit('test:dev', deviceLimits, 5000 + 61_000).allowed, true, 'allowed after a minute');

console.log('rate-limit tests passed');
