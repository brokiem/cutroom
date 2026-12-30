import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
} from 'firebase/firestore';

/**
 * Public Firebase web config for the production project. Firebase web keys are
 * identifiers, not secrets — access is controlled by Firestore Security Rules.
 * Any VITE_FIREBASE_* environment variable overrides these values.
 */
const productionConfig = {
  apiKey: 'AIzaSyBsGSu0aPG12kLr19Q0PwrnJe4mkvjFuX8',
  authDomain: 'music-library-c98e4.firebaseapp.com',
  projectId: 'music-library-c98e4',
  appId: '1:862481200654:web:e4afd9a1b936e69cd7ae5f',
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || productionConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || productionConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || productionConfig.projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || productionConfig.appId,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleAuthEnabled = import.meta.env.VITE_ENABLE_GOOGLE_AUTH !== 'false';

const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
const EMULATOR_FLAG = '__cutroomEmulatorsConnected__';

if (useEmulators && !(globalThis as Record<string, unknown>)[EMULATOR_FLAG]) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  (globalThis as Record<string, unknown>)[EMULATOR_FLAG] = true;
}

export class NotCuratorError extends Error {
  constructor() {
    super("This account isn't on the curator list.");
    this.name = 'NotCuratorError';
  }
}

async function assertCurator(user: User): Promise<void> {
  // The admin document can only be read by its owner. Its existence is what
  // both the UI and Firestore Security Rules use to grant edit access.
  const adminSnap = await getDoc(doc(db, 'admins', user.uid));
  if (!adminSnap.exists()) {
    await signOut(auth);
    throw new NotCuratorError();
  }
}

export async function signInCuratorWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  try {
    await assertCurator(credential.user);
  } catch (error) {
    if (error instanceof NotCuratorError) throw error;
    await signOut(auth).catch(() => undefined);
    throw error;
  }
  return credential.user;
}

export async function signInCuratorWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  try {
    await assertCurator(credential.user);
  } catch (error) {
    if (error instanceof NotCuratorError) throw error;
    await signOut(auth).catch(() => undefined);
    throw error;
  }
  return credential.user;
}

export async function signOutCurator(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged, doc, getDoc };
export type { User };
