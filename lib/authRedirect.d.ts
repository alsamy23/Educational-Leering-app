export const AUTH_RETURN_KEY: string;
export function sanitizeAuthReturnPath(value: unknown): string;
export function shouldUseRedirectSignIn(opts?: { userAgent?: string; maxTouchPoints?: number; coarsePointer?: boolean }): boolean;
export const REDIRECT_FALLBACK_CODES: Set<string>;
