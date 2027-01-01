import crypto from 'node:crypto';

// ScholarEarn Founder CRM + privacy-safe activity tracking.
// Events are aggregate product usage only: allowlisted names/props, hashed
// device/session ids, raw IP never stored, classroom student pages and
// founder/admin pages excluded. No student names, scores or emails in CRM.

export const FOUNDER_EMAIL = 'alsamy36@gmail.com';
export const ACTIVITY_COLLECTION = 'activity_events';
export const DATA_STARTS = '2027-01-01';

export const ALLOWED_EVENTS = new Set([
  'page_view', 'guest_start', 'google_login_click', 'google_login_success',
  'challenge_start', 'challenge_complete', 'level_cleared', 'demo_question_started',
  'demo_question_answered', 'share_click', 'daily_board_view', 'daily_board_select',
  'case_study_view', 'case_study_start', 'case_study_complete', 'topic_view',
  'classroom_teacher_view', 'classroom_challenge_created', 'search', 'search_failed',
  'feedback_report', 'feedback_rating',
]);
const ALLOWED_PROPS = ['path','tool','board','class','subject','topic','level','source','method','audience','state','timer_seconds','rating','reason'];
const PII = /@|(\+?\d[\d\s-]{7,}\d)/;

export function isExcludedPath(path) {
  const p = String(path || '/').split('?')[0].replace(/\/+$/, '') || '/';
  return p === '/crm' || p.startsWith('/admin') ||
    (p.startsWith('/classroom/') && p.length > '/classroom/'.length);
}
export function sanitizeEvent(input) {
  if (!input || typeof input !== 'object') return null;
  const event = String(input.event || '').trim();
  if (!ALLOWED_EVENTS.has(event)) return null;
  const path = String(input.path || '/').split('?')[0].slice(0, 160);
  if (isExcludedPath(path)) return null;
  const props = {};
  const raw = (input.props && typeof input.props === 'object') ? input.props : {};
  for (const k of ALLOWED_PROPS) {
    if (raw[k] === undefined || raw[k] === null || raw[k] === '') continue;
    if (typeof raw[k] === 'number') { props[k] = Math.max(0, Math.min(100000, raw[k])); continue; }
    const v = String(raw[k]).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!v || PII.test(v)) continue;
    props[k] = k === 'path' ? v.split('?')[0] : v;
  }
  if (props.path && isExcludedPath(props.path)) return null;
  const deviceId = String(input.deviceId || '');
  const sessionId = String(input.sessionId || '');
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(deviceId) || !/^[A-Za-z0-9_-]{8,80}$/.test(sessionId)) return null;
  return { event, path, props, deviceId, sessionId, isNewVisitor: input.isNewVisitor === true };
}
export const hashId = (v, secret) =>
  crypto.createHmac('sha256', secret || 'scholarearn-activity').update(String(v)).digest('hex').slice(0, 32);

export function istDay(ms) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}
const top = (map, n = 8) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, count]) => ({ label, count }));
const bump = (map, k) => { if (k) map.set(k, (map.get(k) || 0) + 1); };

/** Pure aggregation over activity docs [{event,path,props,deviceHash,isNewVisitor,createdAtMs}] */
export function aggregateActivity(events, nowMs = Date.now()) {
  const today = istDay(nowMs);
  const dayMs = 86400000;
  const visitorsToday = new Set(), newToday = new Set(), visitors7 = new Set(), visitors30 = new Set();
  const lastSeen = new Map();
  const pages = new Map(), tools = new Map(), topics = new Map(), subjects = new Map(),
    searches = new Map(), failed = new Map(), daily = new Map();
  const counts = {};
  let pageViewsToday = 0;
  for (const e of events) {
    counts[e.event] = (counts[e.event] || 0) + 1;
    const day = istDay(e.createdAtMs);
    if (e.deviceHash) {
      lastSeen.set(e.deviceHash, Math.max(lastSeen.get(e.deviceHash) || 0, e.createdAtMs));
      if (day === today) { visitorsToday.add(e.deviceHash); if (e.isNewVisitor) newToday.add(e.deviceHash); }
      if (nowMs - e.createdAtMs < 7 * dayMs) visitors7.add(e.deviceHash);
      if (nowMs - e.createdAtMs < 30 * dayMs) visitors30.add(e.deviceHash);
    }
    if (e.event === 'page_view') {
      bump(pages, e.path); bump(daily, day);
      if (day === today) pageViewsToday++;
      if (e.path === '/daily-board-20') bump(tools, 'Daily Board 20');
      else if (e.path === '/case-study') bump(tools, 'Case-Study Speed');
      else if (e.path === '/classroom') bump(tools, 'Classroom Challenge');
      else if (e.path.startsWith('/topics')) bump(tools, 'Board Topics');
      else if (e.path === '/') bump(tools, 'Timed Practice');
    }
    bump(topics, e.props?.topic); bump(subjects, e.props?.subject);
    if (e.event === 'search') bump(searches, e.props?.topic || e.props?.subject);
    if (e.event === 'search_failed') bump(failed, e.props?.path || e.path);
  }
  const chart = [];
  for (let i = 13; i >= 0; i--) { const d = istDay(nowMs - i * dayMs); chart.push({ day: d, views: daily.get(d) || 0 }); }
  const active30 = [...lastSeen.values()].filter(t => nowMs - t < 30 * dayMs).length;
  return {
    visitorsToday: visitorsToday.size, newVisitorsToday: newToday.size,
    returningVisitorsToday: Math.max(0, visitorsToday.size - newToday.size),
    visitors7d: visitors7.size, visitors30d: visitors30.size, pageViewsToday,
    counts, topPages: top(pages), topTools: top(tools), topTopics: top(topics),
    topSubjects: top(subjects), searches: top(searches), failedSearches: top(failed),
    chart14d: chart, activeDevices30d: active30,
    inactiveDevices30d: Math.max(0, lastSeen.size - active30),
    funnel: {
      guestStart: counts.guest_start || 0, googleLoginClick: counts.google_login_click || 0,
      googleLoginSuccess: counts.google_login_success || 0,
      challengeStart: counts.challenge_start || 0, challengeComplete: counts.challenge_complete || 0,
    },
  };
}

// ---------- Google service-account REST (same pattern as email campaign) ----------
function serviceAccount() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  const b64 = (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '').trim();
  if (!raw && !b64) return null;
  try {
    const p = JSON.parse(raw || Buffer.from(b64, 'base64').toString('utf8'));
    if (!p.client_email || !p.private_key) return null;
    p.private_key = String(p.private_key).replace(/\\n/g, '\n');
    return p;
  } catch { return null; }
}
const b64url = (b) => Buffer.from(b).toString('base64url');
async function googleAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({
    iss: sa.client_email, sub: sa.client_email, aud: 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/datastore',
    iat: now, exp: now + 3600,
  }));
  const s = crypto.createSign('RSA-SHA256'); s.update(`${head}.${claims}`);
  const jwt = `${head}.${claims}.${s.sign(sa.private_key, 'base64url')}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  return (await res.json()).access_token;
}
const fsBase = (cfg) => `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents`;
async function listDocs(token, cfg, collection, pageSize = 1000) {
  const docs = []; let pageToken = '';
  do {
    const url = `${fsBase(cfg)}/${collection}?pageSize=${pageSize}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 404) return docs;
    if (!res.ok) throw new Error(`Firestore list ${collection} failed (${res.status})`);
    const data = await res.json();
    docs.push(...(data.documents || []));
    pageToken = data.nextPageToken || '';
  } while (pageToken && docs.length < 5000);
  return docs;
}
function fieldVal(f) {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return f.doubleValue;
  if ('booleanValue' in f) return f.booleanValue;
  if ('timestampValue' in f) return Date.parse(f.timestampValue);
  if ('mapValue' in f) return Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, v]) => [k, fieldVal(v)]));
  return undefined;
}
const docFields = (d) => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, fieldVal(v)]));
function encodeFields(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') out[k] = { stringValue: v };
    else if (typeof v === 'boolean') out[k] = { booleanValue: v };
    else if (typeof v === 'number') out[k] = { integerValue: String(Math.round(v)) };
    else if (v && typeof v === 'object') out[k] = { mapValue: { fields: encodeFields(v) } };
  }
  return out;
}
async function createDoc(token, cfg, collection, fields) {
  const res = await fetch(`${fsBase(cfg)}/${collection}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: encodeFields(fields) }),
  });
  if (!res.ok) throw new Error(`Firestore create failed (${res.status})`);
}
async function requireFounder(req, cfg) {
  const idToken = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!idToken) return false;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return false;
  const u = ((await res.json().catch(() => ({}))).users || [])[0];
  return !!u && (u.email || '').toLowerCase() === FOUNDER_EMAIL && u.emailVerified === true;
}
const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(JSON.stringify(body));
};
// Best-effort per-instance rate limit; key is hashed, never stored.
const buckets = new Map();
function rateOk(req) {
  const ip = String(req.headers?.['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  const key = hashId(ip, process.env.CRON_SECRET || 'rate');
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter(t => now - t < 60000);
  if (arr.length >= 120) return false;
  arr.push(now); buckets.set(key, arr);
  return true;
}

export function createCrmHandler(cfg) {
  return async function handler(req, res) {
    try {
      const url = new URL(req.url || '/', 'https://scholarearn.com');
      const action = url.searchParams.get('action') || '';
      const sa = serviceAccount();
      if (action === 'event') {
        if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only.' });
        const origin = String(req.headers?.origin || '');
        if (origin && !/^https:\/\/(www\.)?scholarearn\.com$/.test(origin) && !origin.includes('localhost')) {
          return json(res, 403, { success: false, error: 'Cross-site event rejected.' });
        }
        if (!rateOk(req)) return json(res, 429, { success: false, error: 'Too many events.' });
        const clean = sanitizeEvent(req.body);
        if (!clean) return json(res, 400, { success: false, error: 'Event rejected (not allowlisted or excluded page).' });
        if (!sa) return json(res, 503, { success: false, error: 'Activity store not configured.' });
        const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || '';
        const token = await googleAccessToken(sa);
        await createDoc(token, cfg, ACTIVITY_COLLECTION, {
          event: clean.event, path: clean.path, props: clean.props,
          deviceHash: hashId(clean.deviceId, secret), sessionHash: hashId(clean.sessionId, secret),
          isNewVisitor: clean.isNewVisitor, createdAtMs: Date.now(),
        });
        return json(res, 202, { success: true });
      }
      if (action === 'summary') {
        if (!(await requireFounder(req, cfg))) return json(res, 401, { success: false, error: 'Founder login required.' });
        if (!sa) return json(res, 503, { success: false, error: 'CRM store not configured.' });
        const token = await googleAccessToken(sa);
        const [activity, users, challenges, feedback, sends, optOuts] = await Promise.all([
          listDocs(token, cfg, ACTIVITY_COLLECTION), listDocs(token, cfg, 'users'),
          listDocs(token, cfg, 'classroomChallenges'), listDocs(token, cfg, 'questionFeedback'),
          listDocs(token, cfg, 'emailCampaignSends'), listDocs(token, cfg, 'emailOptOuts'),
        ]);
        const events = activity.map(docFields).filter(e => e.event && e.createdAtMs);
        // Classroom results: count documents only, never read names/scores.
        let classroomResults = 0;
        for (const c of challenges.slice(0, 200)) {
          const id = c.name.split('/').pop();
          const results = await listDocs(token, cfg, `classroomChallenges/${id}/results`, 1000).catch(() => []);
          classroomResults += results.length;
        }
        const fb = feedback.map(docFields);
        const ratings = fb.filter(f => f.kind === 'rating' && f.rating);
        const sendDocs = sends.map(docFields);
        const quizRoundsSaved = users.reduce((n, d) => n + (Number(docFields(d).totalQuizzes) || 0), 0);
        return json(res, 200, {
          success: true, dataStarts: DATA_STARTS, generatedAt: new Date().toISOString(),
          activity: aggregateActivity(events),
          totals: {
            registeredUsers: users.length, quizRoundsSaved,
            classroomChallenges: challenges.length, classroomResults,
            feedbackReports: fb.filter(f => f.kind === 'report').length,
            feedbackRatings: ratings.length,
            avgRating: ratings.length ? Math.round((ratings.reduce((n, f) => n + Number(f.rating), 0) / ratings.length) * 10) / 10 : null,
            emailSent: sendDocs.filter(s => !s.status || s.status === 'sent').length,
            emailOptOuts: optOuts.length,
          },
          privacy: 'Aggregate only. No student names, scores or emails. Classroom student pages are not tracked.',
        });
      }
      return json(res, 404, { success: false, error: 'Unknown action.' });
    } catch (err) {
      console.error('CRM error:', err?.message || 'unknown');
      return json(res, 503, { success: false, error: 'CRM unavailable.' });
    }
  };
}
