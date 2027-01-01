export const AUTH_RETURN_KEY = 'scholarearn_auth_return';
const ALLOWED = [/^\/$/, /^\/crm$/, /^\/admin\/crm$/, /^\/admin\/feedback$/, /^\/classroom(\/[A-Za-z0-9_-]+)?$/, /^\/case-study(\?.*)?$/, /^\/daily-board-20(\?.*)?$/, /^\/topics(\/[a-z0-9-]+)?$/];
export function sanitizeAuthReturnPath(value) {
  if (!value || typeof value !== 'string') return '/';
  let path;
  try { const u = new URL(value, 'https://scholarearn.com'); if (u.origin !== 'https://scholarearn.com') return '/'; path = u.pathname + u.search; } catch { return '/'; }
  if (path.startsWith('//') || path.includes('\\')) return '/';
  return ALLOWED.some(r => r.test(path)) ? path : '/';
}
export function shouldUseRedirectSignIn({ userAgent = '', maxTouchPoints = 0, coarsePointer = false } = {}) {
  return coarsePointer || maxTouchPoints > 0 || /Android|iPhone|iPad|Mobile|WhatsApp|Instagram|FBAN|FBAV/i.test(userAgent);
}
export const REDIRECT_FALLBACK_CODES = new Set([
  'auth/popup-blocked','auth/popup-closed-by-user','auth/cancelled-popup-request',
  'auth/internal-error','auth/web-storage-unsupported','auth/operation-not-supported-in-this-environment'
]);
