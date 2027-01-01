import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  getRedirectResult, signOut, signInAnonymously, setPersistence, browserLocalPersistence, type User,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';
import { AUTH_RETURN_KEY, sanitizeAuthReturnPath, shouldUseRedirectSignIn, REDIRECT_FALLBACK_CODES } from './lib/authRedirect.js';

// Initialize Firebase SDK
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

/**
 * Human-readable Google sign-in errors. The important one in production was
 * auth/unauthorized-domain: Firebase rejects the popup before Google opens
 * unless the exact site hostname is listed under Firebase Console ->
 * Authentication -> Settings -> Authorized domains.
 */
export function googleSignInErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code || '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google sign-in is not enabled for ${host} yet. Add ${host} in Firebase Authentication > Settings > Authorized domains, then try again. You can play as Guest now.`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for ScholarEarn, or open scholarearn.com directly in Chrome and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was closed before it finished. Tap Continue with Google and complete the Google account step.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled in Firebase Authentication. Enable the Google provider, then try again.';
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser blocked Google sign-in storage. Open scholarearn.com/crm directly in Chrome, allow cookies, then try again.';
    case 'auth/internal-error':
      return 'Google sign-in stopped inside the browser. Tap Continue with Google again — it will open Google in this same tab and return here.';
    case 'auth/network-request-failed':
      return 'Network problem during Google sign-in. Check your internet connection and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'This email already has a different sign-in method. Use that method, or try another Google account.';
    default:
      return `Google sign-in could not finish${code ? ` (${code})` : ''}. Open scholarearn.com directly in Chrome (not inside WhatsApp/Instagram), then try again.`;
  }
}

let googleLoginInFlight: Promise<User> | null = null;

function rememberReturnPath(explicit?: string) {
  const current = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';
  const safe = sanitizeAuthReturnPath(explicit || current);
  try { sessionStorage.setItem(AUTH_RETURN_KEY, safe); localStorage.setItem(AUTH_RETURN_KEY, JSON.stringify({ path: safe, at: Date.now() })); } catch { /* private mode */ }
  return safe;
}

export const loginWithGoogle = (options?: { returnPath?: string; loginHint?: string }): Promise<User> => {
  if (googleLoginInFlight) return googleLoginInFlight;
  googleLoginInFlight = (async () => {
    rememberReturnPath(options?.returnPath);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account', ...(options?.loginHint ? { login_hint: options.loginHint } : {}) });
    try { await setPersistence(auth, browserLocalPersistence); } catch { /* continue */ }
    const useRedirect = typeof window !== 'undefined' && shouldUseRedirectSignIn({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints || 0,
      coarsePointer: window.matchMedia?.('(pointer: coarse)').matches || false,
    });
    if (useRedirect) {
      await signInWithRedirect(auth, provider);
      return new Promise<User>(() => {});
    }
    try {
      const result = await signInWithPopup(auth, provider);
      try { sessionStorage.removeItem(AUTH_RETURN_KEY); localStorage.removeItem(AUTH_RETURN_KEY); } catch { /* ignore */ }
      return result.user;
    } catch (error) {
      const code = (error as { code?: string } | null)?.code || '';
      if (REDIRECT_FALLBACK_CODES.has(code)) {
        await signInWithRedirect(auth, provider);
        return new Promise<User>(() => {});
      }
      console.error('Error signing in with Google', error);
      throw error;
    }
  })().finally(() => { googleLoginInFlight = null; });
  return googleLoginInFlight;
};

export function consumeAuthReturnPath(): string | null {
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(AUTH_RETURN_KEY);
    if (!saved) {
      const raw = localStorage.getItem(AUTH_RETURN_KEY);
      if (raw) { const parsed = JSON.parse(raw); if (Date.now() - Number(parsed.at || 0) < 15 * 60 * 1000) saved = parsed.path; }
    }
    sessionStorage.removeItem(AUTH_RETURN_KEY); localStorage.removeItem(AUTH_RETURN_KEY);
  } catch { /* ignore */ }
  return saved ? sanitizeAuthReturnPath(saved) : null;
}

/** Call once on app load to finish redirect sign-in and return to saved page. */
export const completeGoogleRedirectSignIn = async (): Promise<User | null> => {
  const result = await getRedirectResult(auth);
  if (result?.user) {
    const safe = consumeAuthReturnPath();
    const current = window.location.pathname + window.location.search;
    if (safe && safe !== current) window.location.replace(safe);
  }
  return result?.user ?? null;
};

export const loginAnonymously = async () => {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error) {
    console.error("Error signing in anonymously", error);
    throw error;
  }
};

export const logout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out", error);
    throw error;
  }
};

// Error handling wrapper
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
