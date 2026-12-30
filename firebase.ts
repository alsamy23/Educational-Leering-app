import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  getRedirectResult, signOut, signInAnonymously, type User,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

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
    case 'auth/network-request-failed':
      return 'Network problem during Google sign-in. Check your internet connection and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'This email already has a different sign-in method. Use that method, or try another Google account.';
    default:
      return 'Google sign-in could not open. Open scholarearn.com directly in Chrome (not inside WhatsApp/Instagram), then try again. You can play as Guest now.';
  }
}

let googleLoginInFlight: Promise<User> | null = null;

export const loginWithGoogle = (): Promise<User> => {
  // Double-taps used to cancel the first popup (auth/cancelled-popup-request),
  // which looked like "click does nothing". Reuse the in-flight attempt.
  if (googleLoginInFlight) return googleLoginInFlight;
  googleLoginInFlight = (async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const code = (error as { code?: string } | null)?.code || '';
      if (code === 'auth/popup-blocked') {
        // Mobile / in-app browsers often block popups. Redirect keeps the
        // same page URL, so /classroom and /admin/feedback return correctly;
        // App completes it via completeGoogleRedirectSignIn() on load.
        await signInWithRedirect(auth, googleProvider);
        // Page is navigating away; never resolves in practice.
        return new Promise<User>(() => {});
      }
      console.error('Error signing in with Google', error);
      throw error;
    } finally {
      googleLoginInFlight = null;
    }
  })();
  return googleLoginInFlight;
};

/** Call once on app load to finish a redirect sign-in (popup-blocked path). */
export const completeGoogleRedirectSignIn = async (): Promise<User | null> => {
  const result = await getRedirectResult(auth);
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
