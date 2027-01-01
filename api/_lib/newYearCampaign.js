import crypto from 'node:crypto';

// ScholarEarn New Year 2027 registered-user campaign.
// Fail-closed: needs a Firebase service account + Brevo key + secrets in
// Vercel env (never in code/chat). Recipients are ScholarEarn-specific:
// uid present in the ScholarEarn Firestore `users` collection AND a verified,
// non-disabled, non-anonymous Firebase Auth account. The Auth project is
// shared with SmartPE India, so Auth alone must never be the recipient list.

export const CAMPAIGN_ID = 'new-year-2027';
export const SENDER = { name: 'ScholarEarn', email: 'support@scholarearn.com' };
export const FOUNDER_EMAIL = 'alsamy36@gmail.com';
export const SMARTPE_DB_ID = 'ai-studio-7dd992b8-a371-4c71-9a3c-5465d1858cef';
export const DEFAULT_BATCH_CAP = 200; // Brevo free ~300/day shared with SmartPE (25 at 08:00)

const emailOk = (e) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e) && e.length <= 254;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Pure recipient selection, unit-tested in scripts/test-new-year-campaign.mjs */
export function selectRecipients({ scholarUids, authUsers, optOutEmails = new Set(), optOutUids = new Set() }) {
  const authByUid = new Map(authUsers.map((u) => [u.localId, u]));
  const seen = new Set();
  const recipients = [];
  const excluded = { noAuthAccount: 0, anonymous: 0, disabled: 0, unverified: 0, invalid: 0, duplicate: 0, optedOut: 0 };
  for (const uid of scholarUids) {
    const u = authByUid.get(uid);
    if (!u) { excluded.noAuthAccount++; continue; }
    const providers = (u.providerUserInfo || []).map((p) => p.providerId);
    const email = (u.email || '').trim().toLowerCase();
    if (!email && providers.includes('anonymous')) { excluded.anonymous++; continue; }
    if (u.disabled) { excluded.disabled++; continue; }
    if (!u.emailVerified) { excluded.unverified++; continue; }
    if (!emailOk(email)) { excluded.invalid++; continue; }
    if (seen.has(email)) { excluded.duplicate++; continue; }
    seen.add(email);
    if (optOutEmails.has(email) || optOutUids.has(uid)) { excluded.optedOut++; continue; }
    recipients.push({ uid, email, name: (u.displayName || '').trim().slice(0, 80) || 'Student' });
  }
  return { recipients, excluded };
}

export const optOutDocId = (email) => crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
export function unsubscribeToken(uid, email, secret) {
  return crypto.createHmac('sha256', secret).update(`${uid}.${email.trim().toLowerCase()}`).digest('base64url');
}
export function verifyUnsubscribeToken(uid, email, token, secret) {
  if (!uid || !emailOk((email || '').trim().toLowerCase()) || !token || !secret) return false;
  const expected = Buffer.from(unsubscribeToken(uid, email, secret));
  const got = Buffer.from(token);
  return expected.length === got.length && crypto.timingSafeEqual(expected, got);
}
function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(String(a || '')); const bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && ba.length > 0 && crypto.timingSafeEqual(ba, bb);
}

/** Send window: 1-2 Jan 2027, 08:00-20:00 IST (day 2 = split-batch overflow). */
export function isSendWindow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false,
  }).formatToParts(now);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return p.year === '2027' && p.month === '01' && (p.day === '01' || p.day === '02')
    && Number(p.hour) >= 8 && Number(p.hour) < 20;
}

export function buildNewYearEmail(name, unsubscribeUrl) {
  const first = esc((name || 'Student').split(' ')[0]);
  const subject = `🎉 Happy New Year 2027, ${(name || 'Student').split(' ')[0]} — Know it? Answer it faster in the exam.`;
  const cards = [
    ['Daily Board 20', '20 questions for your class (10 or 12) and subject, fresh every day. Practise the board pattern daily.', 'https://scholarearn.com/daily-board-20', 'Play Today’s 20'],
    ['20 CBSE Board Topics', '20 important questions each, grouped by marks, with answer points and time budgets.', 'https://scholarearn.com/topics', 'See Board Topics'],
    ['Case-Study Speed Mode', '4-mark cases, 6-minute timer. See your time per mark and marks per minute.', 'https://scholarearn.com/case-study', 'Try Case-Study Speed'],
    ['Classroom Challenge', 'Teachers share one link or QR. Students play as guests; teacher sees scores and weak topics.', 'https://scholarearn.com/classroom', 'Create a Challenge'],
    ['Timed Guest Practice', 'Pick one topic, beat the timer, clear Levels 1–5. Free, no login needed to start.', 'https://scholarearn.com', 'Start Free Practice'],
    ['Weak-Topic Next Step', 'Instant score after every round, with the exact topic to revise next.', 'https://scholarearn.com', 'Find My Weak Topic'],
  ];
  const cardHtml = (c) => `
              <td class="stack" width="50%" valign="top" style="padding:6px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1E294B;border:1px solid #2B3A5F;border-radius:14px">
                  <tr><td style="padding:18px">
                    <div style="font-size:16px;font-weight:800;color:#F8FAFC">${c[0]}</div>
                    <p style="margin:8px 0 14px;font-size:13px;line-height:1.6;color:#CBD5E1">${c[1]}</p>
                    <a href="${c[2]}" style="display:inline-block;background:#0EA5E9;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:9px 16px;border-radius:8px">${c[3]} →</a>
                  </td></tr>
                </table>
              </td>`;
  const rows = [];
  for (let i = 0; i < cards.length; i += 2) rows.push(`<tr>${cardHtml(cards[i])}${cardHtml(cards[i + 1])}</tr>`);
  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>${esc(subject)}</title>
<style>@media only screen and (max-width:620px){.stack{display:block!important;width:100%!important}.hero-h{font-size:28px!important}.pad{padding:22px 18px!important}}</style>
</head>
<body style="margin:0;padding:0;background:#0B0F19;font-family:Arial,Helvetica,sans-serif;color:#F8FAFC">
<div style="display:none;max-height:0;overflow:hidden">Daily Board 20, board topics, case-study speed and classroom challenges — start 2027 faster.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0F19">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">

  <!-- Brand header: logo + name + tagline directly under -->
  <tr><td align="center" style="padding:6px 0 18px">
    <img src="https://scholarearn.com/email-logo.png" width="76" height="76" alt="ScholarEarn logo" style="display:block;border:0;border-radius:18px;margin:0 auto">
    <div style="margin-top:10px;font-size:32px;font-weight:800;letter-spacing:.2px;color:#F8FAFC">Scholar<span style="color:#38BDF8">Earn</span></div>
    <div style="margin-top:4px;font-size:14px;font-weight:700;color:#FCD34D">Know it? Answer it faster in the exam.</div>
  </td></tr>

  <!-- New Year hero -->
  <tr><td bgcolor="#1D4ED8" style="background:linear-gradient(135deg,#1D4ED8 0%,#0EA5E9 55%,#B45309 130%);border-radius:18px;padding:34px 30px" class="pad">
    <div style="display:inline-block;background:#FCD34D;color:#451A03;font-size:11px;font-weight:800;letter-spacing:1.5px;padding:6px 12px;border-radius:999px">HAPPY NEW YEAR 2027</div>
    <h1 class="hero-h" style="margin:16px 0 10px;font-size:34px;line-height:1.2;color:#FFFFFF">New year. Faster answers.<br>More marks in the same time.</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#E0F2FE">Dear ${first}, many students know the answer — but lose marks because time gets over. In 2027, train your exam speed one topic at a time and prepare for the board exam the smart way.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px"><tr>
      <td style="background:#FFFFFF;border-radius:10px"><a href="https://scholarearn.com/daily-board-20" style="display:inline-block;color:#1D4ED8;text-decoration:none;font-weight:800;font-size:15px;padding:14px 26px">Start Daily Board 20 →</a></td>
      <td width="12"></td>
      <td style="border:2px solid #BAE6FD;border-radius:10px"><a href="https://scholarearn.com/topics" style="display:inline-block;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px">Board Topics</a></td>
    </tr></table>
  </td></tr>

  <!-- Feature cards -->
  <tr><td style="padding:26px 6px 4px">
    <h2 style="margin:0;font-size:20px;color:#F8FAFC">Everything ready for your 2027 preparation</h2>
    <p style="margin:6px 0 0;font-size:13px;color:#94A3B8">New features and challenges, built for board-exam time training.</p>
  </td></tr>
  <tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.join('')}</table></td></tr>

  <!-- 3-step plan -->
  <tr><td style="background:#131C31;border:1px solid #1E294B;border-radius:16px;padding:24px 26px" class="pad">
    <h2 style="margin:0 0 16px;font-size:18px;color:#FCD34D">Your simple 3-step start plan</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td width="38" valign="top"><div style="width:28px;height:28px;border-radius:50%;background:#2563EB;color:#fff;font-weight:800;text-align:center;line-height:28px">1</div></td>
          <td style="padding-bottom:14px"><b style="color:#F8FAFC">Pick your class and subject</b><div style="font-size:13px;color:#CBD5E1;line-height:1.6">Class 10 or 12 — Daily Board 20 gives a fresh set every day.</div></td></tr>
      <tr><td width="38" valign="top"><div style="width:28px;height:28px;border-radius:50%;background:#0EA5E9;color:#fff;font-weight:800;text-align:center;line-height:28px">2</div></td>
          <td style="padding-bottom:14px"><b style="color:#F8FAFC">Answer against the timer</b><div style="font-size:13px;color:#CBD5E1;line-height:1.6">Marks-based time budgets teach you how fast each answer must be.</div></td></tr>
      <tr><td width="38" valign="top"><div style="width:28px;height:28px;border-radius:50%;background:#B45309;color:#fff;font-weight:800;text-align:center;line-height:28px">3</div></td>
          <td><b style="color:#F8FAFC">Fix the weak topic, repeat tomorrow</b><div style="font-size:13px;color:#CBD5E1;line-height:1.6">Instant score shows exactly what to revise next. Small daily speed wins compound.</div></td></tr>
    </table>
    <div style="text-align:center;margin-top:20px">
      <a href="https://scholarearn.com" style="display:inline-block;background:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:800;font-size:15px;padding:14px 32px;border-radius:10px">Start Practising Free →</a>
      <div style="margin-top:8px;font-size:12px;color:#94A3B8">Play as guest · login only to save progress</div>
    </div>
  </td></tr>

  <!-- Trust strip -->
  <tr><td style="padding:16px 6px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0F172A;border:1px solid #1E294B;border-radius:12px">
      <tr><td align="center" style="padding:14px 18px;font-size:12px;line-height:1.7;color:#CBD5E1">
        <b style="color:#FCD34D">Teacher-built</b> · Free to try · Badges &amp; points only — <b>no cash payment</b><br>
        Expected-type practice, <b>not guaranteed</b> board questions or marks — always verify with your textbook and teacher.
      </td></tr>
    </table>
  </td></tr>

  <!-- Founder signature -->
  <tr><td style="padding:24px 6px 0">
    <p style="margin:0;font-size:14px;line-height:1.65;color:#E2E8F0">Share ScholarEarn with one student or teacher who loses marks on time. Happy New Year, and all the best for your exams!</p>
    <p style="margin:16px 0 0;font-size:15px;line-height:1.55;color:#F8FAFC"><b>L Samy — Founder and CEO, ScholarEarn</b><br><span style="color:#94A3B8;font-size:13px">Teacher, 15+ years</span></p>
  </td></tr>

  <!-- Footer -->
  <tr><td align="center" style="padding:26px 10px 4px;border-top:1px solid #1E294B;margin-top:20px">
    <div style="font-size:12px;line-height:1.8;color:#94A3B8">
      ScholarEarn · <a href="https://scholarearn.com" style="color:#38BDF8;text-decoration:none">scholarearn.com</a> ·
      <a href="mailto:support@scholarearn.com" style="color:#38BDF8;text-decoration:none">support@scholarearn.com</a><br>
      You are receiving this because you registered on ScholarEarn.<br>
      <a href="${esc(unsubscribeUrl)}" style="color:#94A3B8;text-decoration:underline">Unsubscribe from update emails</a>
    </div>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
  const text = [
    'ScholarEarn',
    'Know it? Answer it faster in the exam.',
    '',
    `Happy New Year 2027, ${(name || 'Student').split(' ')[0]}!`,
    'New year. Faster answers. More marks in the same time.',
    '',
    'Many students know the answer — but lose marks because time gets over.',
    'In 2027, train your exam speed one topic at a time.',
    '',
    'Everything ready for your 2027 preparation:',
    ...cards.map((c) => `- ${c[0]} — ${c[1]} ${c[2]}`),
    '',
    'Your simple 3-step start plan:',
    '1. Pick your class and subject — Daily Board 20 gives a fresh set every day.',
    '2. Answer against the timer — marks-based time budgets.',
    '3. Fix the weak topic, repeat tomorrow.',
    '',
    'Start practising free: https://scholarearn.com',
    'Play as guest — login only to save progress.',
    'Teacher-built. Badges and points only — no cash payment.',
    'Expected-type practice, not guaranteed board questions or marks — always verify with your textbook and teacher.',
    '',
    'Share ScholarEarn with one student or teacher who loses marks on time.',
    'Happy New Year, and all the best for your exams!',
    '',
    'L Samy — Founder and CEO, ScholarEarn',
    'Teacher, 15+ years',
    '',
    '—',
    'ScholarEarn · scholarearn.com · support@scholarearn.com',
    'You are receiving this because you registered on ScholarEarn.',
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join('\n');
  return { subject, html, text };
}

// ---------- Google service-account REST (no extra dependency) ----------
function serviceAccount() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  const b64 = (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '').trim();
  if (!raw && !b64) return null;
  try {
    const parsed = JSON.parse(raw || Buffer.from(b64, 'base64').toString('utf8'));
    if (!parsed.client_email || !parsed.private_key) return null;
    parsed.private_key = String(parsed.private_key).replace(/\\n/g, '\n');
    return parsed;
  } catch { return null; }
}
const b64url = (buf) => Buffer.from(buf).toString('base64url');
async function googleAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({
    iss: sa.client_email, sub: sa.client_email,
    aud: 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit',
    iat: now, exp: now + 3600,
  }));
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claims}`);
  const jwt = `${header}.${claims}.${signer.sign(sa.private_key, 'base64url')}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  return (await res.json()).access_token;
}
async function firestoreListIds(token, projectId, dbId, collection) {
  const ids = []; const docs = [];
  let pageToken = '';
  do {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/${collection}?pageSize=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Firestore list ${collection} failed (${res.status})`);
    const data = await res.json();
    for (const d of data.documents || []) { ids.push(d.name.split('/').pop()); docs.push(d); }
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return { ids, docs };
}
async function firestoreGetDoc(token, projectId, dbId, path) {
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore get failed (${res.status})`);
  return res.json();
}
async function firestoreSetDoc(token, projectId, dbId, path, fields) {
  const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const body = { fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { stringValue: String(v) }])) };
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/${path}?${mask}`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Firestore write failed (${res.status})`);
}
async function listAuthUsers(token, projectId) {
  const users = []; let nextPageToken = '';
  do {
    const url = `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:batchGet?maxResults=1000${nextPageToken ? `&nextPageToken=${encodeURIComponent(nextPageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Auth list failed (${res.status})`);
    const data = await res.json();
    users.push(...(data.users || []));
    nextPageToken = data.nextPageToken || '';
  } while (nextPageToken);
  return users;
}

export function missingEnv() {
  const missing = [];
  if (!serviceAccount()) missing.push('FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_SERVICE_ACCOUNT_BASE64)');
  if (!(process.env.BREVO_API_KEY || '').trim()) missing.push('BREVO_API_KEY');
  if (!(process.env.EMAIL_UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || '').trim()) missing.push('EMAIL_UNSUBSCRIBE_SECRET');
  if (!(process.env.CRON_SECRET || '').trim()) missing.push('CRON_SECRET');
  return missing;
}
const campaignSecret = () => (process.env.EMAIL_UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || '').trim();

async function loadRecipients(config) {
  const sa = serviceAccount();
  if (!sa) return null;
  const token = await googleAccessToken(sa);
  const projectId = config.projectId;
  const scholarDb = config.firestoreDatabaseId;
  const [scholarUsers, optOuts, authUsers] = await Promise.all([
    firestoreListIds(token, projectId, scholarDb, 'users'),
    firestoreListIds(token, projectId, scholarDb, 'emailOptOuts'),
    listAuthUsers(token, projectId),
  ]);
  const optOutEmails = new Set(); const optOutUids = new Set();
  for (const d of optOuts.docs) {
    const f = d.fields || {};
    if (f.email?.stringValue) optOutEmails.add(f.email.stringValue.toLowerCase());
    if (f.uid?.stringValue) optOutUids.add(f.uid.stringValue);
  }
  const { recipients, excluded } = selectRecipients({
    scholarUids: scholarUsers.ids, authUsers, optOutEmails, optOutUids,
  });
  // Overlap with SmartPE (count only): dual-registered and already-sent.
  let smartpeRegisteredOverlap = null; let smartpeAlreadySentOverlap = null;
  try {
    const [smartpeUsers, smartpeSends] = await Promise.all([
      firestoreListIds(token, projectId, SMARTPE_DB_ID, 'users'),
      firestoreListIds(token, projectId, SMARTPE_DB_ID, 'emailCampaignSends'),
    ]);
    const spUids = new Set(smartpeUsers.ids);
    const spSent = new Set(smartpeSends.ids);
    smartpeRegisteredOverlap = recipients.filter((r) => spUids.has(r.uid)).length;
    smartpeAlreadySentOverlap = recipients.filter((r) => spSent.has(`${CAMPAIGN_ID}_${r.uid}`)).length;
  } catch { /* overlap is informational only */ }
  return {
    token, projectId, scholarDb, recipients, excluded,
    scholarUserDocs: scholarUsers.ids.length, totalAuthUsers: authUsers.length,
    smartpeRegisteredOverlap, smartpeAlreadySentOverlap,
  };
}


// ---------- Direct-send export (Muse cron + Brevo connector) ----------
// The Brevo key lives in Muse Secure Vault, not Vercel. During the send
// window only, this endpoint exports a batch of recipients + rendered emails
// encrypted to Muse's public key (hybrid RSA-OAEP + AES-256-GCM). Anyone
// fetching it gets ciphertext only. Claims are logged so batches never
// double-send; the export token (inside the ciphertext) authenticates the
// confirm callback that marks each uid sent/failed.
export const DIRECT_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAjioKbbAE3tZSa1gJgT2N
e6gO+zofCFWELyKndguhQRkVPChRGG7J29ePjeGRmzsxz1yVSyH9NcgOTHGJpInb
hilVJE7KxX0DPh66ytLsd6s/57dRzx1mU46UWmgL2BxXJAcUHyEVz5Gq9xk8YJDO
LBu56I4QVCP7TKpUoNlJcZOAsBBZDeAmKTOWuYPwRIXVYzYlLYmbQ1AE73bqvPCU
ELfp5XEs49MMM02HB0dufejtm7SoMEqE+MykKzys0nmxtBg0mHjS9utTOZ71XWzW
5CM5hPo8pZZPR1YUbw/9xWOolYvTu6LqAlhvrxBJYzzoxVPsyqUefBT3fTEG53K7
KA2fdTm/GKyc/XYWxcusl3dT58ZetjjfzYWcGWVl7JhOMhRAYcyfC+qHhV+zNaFk
LOu6M1MbBuNGiUO0S4Owe2p70uJkynwCU0z4BHGFyzex6wSjLkqjp37SKfQ0XEUk
vybOw0XCtWBXGxOERTYcRa7h4ESKCaxJgoYN2oI0u5pnAgMBAAE=
-----END PUBLIC KEY-----`;
export function encryptForDirectSend(obj, publicKeyPem = DIRECT_PUBLIC_KEY_PEM) {
  const aesKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(obj), 'utf8'), cipher.final()]);
  const wrappedKey = crypto.publicEncrypt(
    { key: publicKeyPem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, aesKey);
  return {
    wrappedKey: wrappedKey.toString('base64'), iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64'),
  };
}
const sha256hex = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');

async function directExport(config, batchCap) {
  const missing = missingEnv().filter((m) => !m.startsWith('BREVO') && !m.startsWith('CRON'));
  if (missing.length) return { status: 503, body: { success: false, error: 'Campaign env not configured.', missingEnv: missing } };
  const loaded = await loadRecipients(config);
  if (!loaded) return { status: 503, body: { success: false, error: 'Recipient list unavailable.' } };
  const { token, projectId, scholarDb, recipients, excluded } = loaded;
  const sends = await firestoreListIds(token, projectId, scholarDb, 'emailCampaignSends');
  const sendById = new Map(sends.docs.map((d) => [d.name.split('/').pop(), d.fields || {}]));
  const now = Date.now();
  const eligible = []; let alreadySent = 0; let claimedActive = 0;
  for (const r of recipients) {
    const prior = sendById.get(`${CAMPAIGN_ID}_${r.uid}`);
    if (prior && prior.status?.stringValue === 'sent') { alreadySent++; continue; }
    if (prior && prior.status?.stringValue === 'claimed') {
      const claimedAt = Date.parse(prior.claimedAt?.stringValue || '');
      if (claimedAt && now - claimedAt < 2 * 3600 * 1000) { claimedActive++; continue; }
    }
    if (prior && !prior.status) { alreadySent++; continue; } // legacy server-sent log
    eligible.push(r);
  }
  const batch = eligible.slice(0, batchCap);
  const exportId = crypto.randomBytes(12).toString('hex');
  const exportToken = crypto.randomBytes(32).toString('hex');
  const secret = campaignSecret();
  const items = [];
  for (const r of batch) {
    await firestoreSetDoc(token, projectId, scholarDb, `emailCampaignSends/${CAMPAIGN_ID}_${r.uid}`, {
      campaign: CAMPAIGN_ID, uid: r.uid, emailHash: optOutDocId(r.email),
      status: 'claimed', claimedAt: new Date().toISOString(), exportId, provider: 'brevo-direct',
    });
    const unsub = `https://scholarearn.com/api/email-campaign?action=unsubscribe&uid=${encodeURIComponent(r.uid)}&email=${encodeURIComponent(r.email)}&token=${unsubscribeToken(r.uid, r.email, secret)}`;
    const mail = buildNewYearEmail(r.name, unsub);
    items.push({ uid: r.uid, email: r.email, name: r.name, subject: mail.subject, html: mail.html, text: mail.text, unsubscribeUrl: unsub });
  }
  await firestoreSetDoc(token, projectId, scholarDb, `emailCampaignExports/${exportId}`, {
    campaign: CAMPAIGN_ID, tokenHash: sha256hex(exportToken),
    count: String(items.length), createdAt: new Date().toISOString(),
  });
  return {
    status: 200,
    body: {
      success: true, exportId, batchCount: items.length,
      recipientCount: recipients.length, alreadySent, claimedActive,
      remainingAfterBatch: eligible.length - batch.length, excluded,
      smartpeRegisteredOverlap: loaded.smartpeRegisteredOverlap,
      smartpeAlreadySentOverlap: loaded.smartpeAlreadySentOverlap,
      encrypted: encryptForDirectSend({ exportId, exportToken, items }),
    },
  };
}

async function directConfirm(config, body) {
  const exportId = String(body.exportId || '');
  const tokenParam = String(body.token || '');
  const results = Array.isArray(body.results) ? body.results.slice(0, 300) : [];
  if (!/^[a-f0-9]{24}$/.test(exportId) || !tokenParam) return { status: 400, body: { success: false, error: 'Bad confirm.' } };
  const sa = serviceAccount();
  if (!sa) return { status: 503, body: { success: false, error: 'Unavailable.' } };
  const token = await googleAccessToken(sa);
  const exp = await firestoreGetDoc(token, config.projectId, config.firestoreDatabaseId, `emailCampaignExports/${exportId}`);
  const expected = exp?.fields?.tokenHash?.stringValue || '';
  if (!expected || !timingSafeEqualStr(sha256hex(tokenParam), expected)) {
    return { status: 403, body: { success: false, error: 'Invalid export token.' } };
  }
  let sent = 0; let failed = 0;
  for (const r of results) {
    if (!r || typeof r.uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(r.uid)) continue;
    const ok = r.status === 'sent';
    await firestoreSetDoc(token, config.projectId, config.firestoreDatabaseId, `emailCampaignSends/${CAMPAIGN_ID}_${r.uid}`, {
      status: ok ? 'sent' : 'failed', sentAt: new Date().toISOString(),
      messageId: String(r.messageId || '').slice(0, 200), exportId,
    });
    if (ok) sent++; else failed++;
  }
  return { status: 200, body: { success: true, sent, failed } };
}

async function brevoSend({ to, name, subject, html, text, unsubscribeUrl }) {
  const key = (process.env.BREVO_API_KEY || '').trim();
  if (!key) return { success: false, error: 'BREVO_API_KEY not configured' };
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: SENDER, replyTo: SENDER,
      to: [{ email: to, name: name || undefined }],
      subject, htmlContent: html, textContent: text,
      headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      tags: ['scholarearn-new-year-2027'],
    }),
  });
  if (!res.ok) return { success: false, error: `Brevo ${res.status}` };
  const data = await res.json().catch(() => ({}));
  return { success: true, messageId: data.messageId || null };
}

async function runCampaign(config, dryRun) {
  const missing = dryRun ? missingEnv().filter((m) => !m.startsWith('BREVO') && !m.startsWith('CRON')) : missingEnv();
  if (missing.length) return { status: 503, body: { success: false, error: 'Campaign env not configured.', missingEnv: missing } };
  const loaded = await loadRecipients(config);
  if (!loaded) return { status: 503, body: { success: false, error: 'Firebase service account env is not configured; recipient list unavailable.' } };
  const { token, projectId, scholarDb, recipients, excluded } = loaded;
  const counts = {
    scholarUserDocs: loaded.scholarUserDocs, totalAuthUsers: loaded.totalAuthUsers,
    recipientCount: recipients.length, excluded,
    smartpeRegisteredOverlap: loaded.smartpeRegisteredOverlap,
    smartpeAlreadySentOverlap: loaded.smartpeAlreadySentOverlap,
  };
  if (dryRun) return { status: 200, body: { success: true, dryRun: true, ...counts } };
  const cap = Math.max(1, Math.min(250, Number(process.env.NEW_YEAR_BATCH_CAP) || DEFAULT_BATCH_CAP));
  const secret = campaignSecret();
  let sent = 0; let skippedAlreadySent = 0; let failed = 0; let attempted = 0;
  for (const r of recipients) {
    if (attempted >= cap) break;
    const sendPath = `emailCampaignSends/${CAMPAIGN_ID}_${r.uid}`;
    const prior = await firestoreGetDoc(token, projectId, scholarDb, sendPath);
    if (prior) { skippedAlreadySent++; continue; }
    attempted++;
    const unsub = `https://scholarearn.com/api/email-campaign?action=unsubscribe&uid=${encodeURIComponent(r.uid)}&email=${encodeURIComponent(r.email)}&token=${unsubscribeToken(r.uid, r.email, secret)}`;
    const mail = buildNewYearEmail(r.name, unsub);
    const result = await brevoSend({ to: r.email, name: r.name, ...mail, unsubscribeUrl: unsub });
    if (result.success) {
      sent++;
      await firestoreSetDoc(token, projectId, scholarDb, sendPath, {
        campaign: CAMPAIGN_ID, uid: r.uid, emailHash: optOutDocId(r.email),
        sentAt: new Date().toISOString(), provider: 'brevo', messageId: result.messageId || '',
      });
    } else failed++;
  }
  return {
    status: 200,
    body: {
      success: failed === 0, ...counts, sent, skippedAlreadySent, failed,
      batchCap: cap, remainingAfterBatch: Math.max(0, recipients.length - skippedAlreadySent - attempted),
    },
  };
}

async function requireFounder(req, config) {
  const auth = String(req.headers?.authorization || '');
  const idToken = auth.replace(/^Bearer\s+/i, '').trim();
  if (!idToken) return false;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return false;
  const data = await res.json().catch(() => ({}));
  const u = (data.users || [])[0];
  return !!u && (u.email || '').toLowerCase() === FOUNDER_EMAIL && u.emailVerified === true;
}

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.end(JSON.stringify(body));
};
const readBody = (req) => (req.body && typeof req.body === 'object' ? req.body : {});

export function createHandler(config) {
  return async function handler(req, res) {
    try {
      const url = new URL(req.url || '/', 'https://scholarearn.com');
      const action = url.searchParams.get('action') || '';
      if (action === 'status') {
        // Counts of configuration only; no secrets, no recipient data.
        return json(res, 200, { success: true, campaign: CAMPAIGN_ID, missingEnv: missingEnv(), sendWindowOpen: isSendWindow() });
      }
      if (action === 'unsubscribe') {
        const uid = url.searchParams.get('uid') || readBody(req).uid || '';
        const email = (url.searchParams.get('email') || readBody(req).email || '').trim().toLowerCase();
        const tokenParam = url.searchParams.get('token') || readBody(req).token || '';
        if (!verifyUnsubscribeToken(uid, email, tokenParam, campaignSecret())) {
          res.statusCode = 403; return res.end('Invalid unsubscribe link.');
        }
        const sa = serviceAccount();
        if (!sa) { res.statusCode = 503; return res.end('Unsubscribe temporarily unavailable. Email support@scholarearn.com.'); }
        const token = await googleAccessToken(sa);
        await firestoreSetDoc(token, config.projectId, config.firestoreDatabaseId, `emailOptOuts/${optOutDocId(email)}`, {
          uid, email, optedOutAt: new Date().toISOString(), source: CAMPAIGN_ID,
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.end('<h1>Unsubscribed</h1><p>You will not receive ScholarEarn update emails. Account emails may still be sent when needed.</p>');
      }
      if (action === 'direct-count') {
        const out = await runCampaign(config, true);
        return json(res, out.status, out.body);
      }
      if (action === 'direct-export') {
        if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only.' });
        if (!isSendWindow()) return json(res, 403, { success: false, error: 'Outside send window (2027-01-01/02 08:00-20:00 IST).' });
        const cap = Math.max(1, Math.min(150, Number(readBody(req).batchCap) || 100));
        const out = await directExport(config, cap);
        return json(res, out.status, out.body);
      }
      if (action === 'direct-confirm') {
        if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only.' });
        const out = await directConfirm(config, readBody(req));
        return json(res, out.status, out.body);
      }
      if (action === 'cron') {
        const expected = (process.env.CRON_SECRET || '').trim();
        const provided = String(req.headers?.['x-cron-secret'] || String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '')).trim();
        if (!expected || !timingSafeEqualStr(provided, expected)) return json(res, 403, { success: false, error: 'Unauthorized scheduled request.' });
        if (!isSendWindow()) return json(res, 200, { success: true, skipped: true, reason: 'Outside 2027-01-01/02 08:00-20:00 IST send window.' });
        const out = await runCampaign(config, false);
        return json(res, out.status, out.body);
      }
      if (action === 'ops-trigger') {
        // One-time 2027-01-01 operator trigger (founder login unavailable).
        // Protected by a 256-bit secret held only by the operator; only its
        // SHA-256 hash is in code. Removed after the send completes.
        if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only.' });
        const provided = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
        const expectedHash = 'a84a603bf78083969612a46476b63c2f876893c9795bb5a1f6eec65a76f7ab4d';
        if (!provided || !timingSafeEqualStr(sha256hex(provided), expectedHash)) {
          return json(res, 403, { success: false, error: 'Unauthorized.' });
        }
        const istDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        if (istDay !== '2027-01-01' || !isSendWindow()) return json(res, 403, { success: false, error: 'Outside 2027-01-01 send window.' });
        const mode = readBody(req).mode;
        if (mode === 'test') {
          const unsub = 'https://scholarearn.com/api/email-campaign?action=unsubscribe&uid=test&email=test%40scholarearn.com&token=test';
          const mail = buildNewYearEmail('L Samy', unsub);
          const result = await brevoSend({
            to: FOUNDER_EMAIL, name: 'L Samy',
            subject: `[TEST] ${mail.subject}`, html: mail.html, text: mail.text, unsubscribeUrl: unsub,
          });
          return json(res, result.success ? 200 : 502, { success: result.success, testTo: 'founder', messageId: result.messageId || null, error: result.error || null });
        }
        if (mode === 'send' && readBody(req).confirm === 'SEND_NEW_YEAR_2027_SCHOLAREARN') {
          const out = await runCampaign(config, false);
          return json(res, out.status, out.body);
        }
        return json(res, 400, { success: false, error: 'mode must be test, or send with confirm.' });
      }
      if (action === 'recipients' || action === 'send' || action === 'test') {
        if (!(await requireFounder(req, config))) return json(res, 401, { success: false, error: 'Founder login required.' });
        if (action === 'test') {
          const missing = missingEnv().filter((m) => m.startsWith('BREVO'));
          if (missing.length) return json(res, 503, { success: false, error: 'Brevo env not configured.', missingEnv: missing });
          const unsub = 'https://scholarearn.com/api/email-campaign?action=unsubscribe&uid=test&email=test%40scholarearn.com&token=test';
          const mail = buildNewYearEmail('L Samy', unsub);
          const result = await brevoSend({
            to: FOUNDER_EMAIL, name: 'L Samy',
            subject: `[TEST] ${mail.subject}`, html: mail.html, text: mail.text, unsubscribeUrl: unsub,
          });
          return json(res, result.success ? 200 : 502, { success: result.success, testTo: 'founder', messageId: result.messageId || null, error: result.error || null });
        }
        if (action === 'recipients') {
          const out = await runCampaign(config, true);
          return json(res, out.status, out.body);
        }
        const body = readBody(req);
        const dryRun = body.dryRun !== false;
        if (!dryRun && body.confirm !== 'SEND_NEW_YEAR_2027_SCHOLAREARN') {
          return json(res, 400, { success: false, error: 'confirm must be SEND_NEW_YEAR_2027_SCHOLAREARN' });
        }
        if (!dryRun && !isSendWindow()) return json(res, 400, { success: false, error: 'Outside send window (2027-01-01/02 08:00-20:00 IST).' });
        const out = await runCampaign(config, dryRun);
        return json(res, out.status, out.body);
      }
      return json(res, 404, { success: false, error: 'Unknown action.' });
    } catch (err) {
      console.error('Email campaign error:', err?.message || 'unknown');
      return json(res, 503, { success: false, error: 'Campaign unavailable.' });
    }
  };
}
