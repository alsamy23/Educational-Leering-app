// Privacy-safe first-party activity events for the Founder CRM.
// Random device/session ids only (server stores HMAC hashes). No names,
// emails, scores or free text. Classroom student pages (/classroom/<token>)
// and founder/admin pages are never tracked.
const DEVICE_KEY = 'scholarearn_activity_device';
const SESSION_KEY = 'scholarearn_activity_session';

function randomId(): string {
  try {
    const a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return `id${Date.now()}${Math.floor(Math.random() * 1e9)}`;
  }
}
function ids(): { deviceId: string; sessionId: string; isNewVisitor: boolean } {
  let deviceId = ''; let isNewVisitor = false;
  try {
    deviceId = localStorage.getItem(DEVICE_KEY) || '';
    if (!deviceId) { deviceId = randomId(); localStorage.setItem(DEVICE_KEY, deviceId); isNewVisitor = true; }
  } catch { deviceId = randomId(); }
  let sessionId = '';
  try {
    sessionId = sessionStorage.getItem(SESSION_KEY) || '';
    if (!sessionId) { sessionId = randomId(); sessionStorage.setItem(SESSION_KEY, sessionId); }
  } catch { sessionId = randomId(); }
  return { deviceId, sessionId, isNewVisitor };
}
export function isExcludedActivityPath(path: string): boolean {
  const p = (path || '/').split('?')[0].replace(/\/+$/, '') || '/';
  return p === '/crm' || p.startsWith('/admin') ||
    (p.startsWith('/classroom/') && p.length > '/classroom/'.length);
}
export function trackActivity(event: string, props: Record<string, string | number | undefined> = {}): void {
  try {
    const path = window.location.pathname || '/';
    if (isExcludedActivityPath(path)) return;
    const clean: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === '') continue;
      if (/name|email|phone|uid|student|score|address/i.test(k)) continue;
      clean[k] = typeof v === 'string' ? v.slice(0, 120) : v;
    }
    const body = JSON.stringify({ event, path, props: clean, ...ids() });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/crm?action=event', new Blob([body], { type: 'application/json' }));
    } else {
      void fetch('/api/crm?action=event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    }
  } catch { /* activity must never break learning */ }
}
