import assert from 'node:assert';
import { sanitizeEvent, isExcludedPath, aggregateActivity, hashId } from '../api/_lib/crmActivity.js';

// Excluded: classroom student pages + founder/admin
assert.equal(isExcludedPath('/classroom/abc123token'), true);
assert.equal(isExcludedPath('/classroom'), false);
assert.equal(isExcludedPath('/crm'), true);
assert.equal(isExcludedPath('/admin/feedback'), true);

// Sanitizer: allowlist only, PII/score dropped, bad event rejected
const ok = sanitizeEvent({ event: 'challenge_complete', path: '/topics/x?score=5', deviceId: 'device1234', sessionId: 'session1234', isNewVisitor: true,
  props: { topic: 'Light', subject: 'Science', score: 5, studentName: 'Asha', email: 'a@b.com', class: 'Class 10' } });
assert.equal(ok.path, '/topics/x');
assert.deepEqual(ok.props, { topic: 'Light', subject: 'Science', class: 'Class 10' });
assert.equal(sanitizeEvent({ event: 'page_view', path: '/classroom/tok123', deviceId: 'device1234', sessionId: 'session1234' }), null);
assert.equal(sanitizeEvent({ event: 'evil', path: '/', deviceId: 'device1234', sessionId: 'session1234' }), null);
assert.equal(sanitizeEvent({ event: 'page_view', path: '/', deviceId: 'x', sessionId: 'session1234' }), null);
assert.notEqual(hashId('device1234', 's'), 'device1234');

// Aggregation: visitors new/returning, tools, funnel, failed search
const now = Date.parse('2027-01-01T06:00:00Z'); // 11:30 IST
const ev = (event, path, deviceHash, props = {}, ago = 0, isNewVisitor = false) =>
  ({ event, path, deviceHash, props, createdAtMs: now - ago, isNewVisitor });
const agg = aggregateActivity([
  ev('page_view', '/', 'd1', {}, 0, true), ev('page_view', '/daily-board-20', 'd1'),
  ev('page_view', '/case-study', 'd2'), ev('guest_start', '/', 'd1'),
  ev('google_login_success', '/', 'd2'), ev('challenge_start', '/', 'd1', { topic: 'Light', subject: 'Science' }),
  ev('challenge_complete', '/', 'd1', { topic: 'Light' }),
  ev('search_failed', '/nope', 'd2', { path: '/nope' }),
  ev('page_view', '/', 'old', {}, 40 * 86400000),
], now);
assert.equal(agg.visitorsToday, 2);
assert.equal(agg.newVisitorsToday, 1);
assert.equal(agg.returningVisitorsToday, 1);
assert.equal(agg.pageViewsToday, 3);
assert.equal(agg.funnel.challengeComplete, 1);
assert.equal(agg.topTools[0].label, 'Timed Practice');
assert.equal(agg.failedSearches[0].label, '/nope');
assert.equal(agg.inactiveDevices30d, 1);
assert.equal(agg.chart14d.length, 14);
console.log('crm-activity tests pass');
