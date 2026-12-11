import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported, Analytics } from 'firebase/analytics';
import {
  Auth,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';

const env = (import.meta as any).env || {};

const firebaseConfig = {
  apiKey: (env.VITE_FIREBASE_API_KEY as string | undefined) || 'AIzaSyAxVcTj5cP3Tz6-JLGQ8KfFy3OrYXaqZZU',
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) || 'sika-15164.firebaseapp.com',
  projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) || 'sika-15164',
  storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined) || 'sika-15164.firebasestorage.app',
  messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined) || '185911224044',
  appId: (env.VITE_FIREBASE_APP_ID as string | undefined) || '1:185911224044:web:dbb069dddef1d9217f67c9',
  measurementId: (env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined) || 'G-0VLQ0524ST',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let analytics: Analytics | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    if (firebaseConfig.storageBucket) {
      storage = getStorage(app);
    }
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
      void isAnalyticsSupported()
        .then((supported) => {
          if (supported && app) {
            analytics = getAnalytics(app);
          }
        })
        .catch(() => {
          // ignore analytics errors (e.g. adblockers)
        });
    }
  } catch (err) {
    console.warn('[SIKA Firebase] Erreur d’initialisation :', err);
  }
}

export {
  app as firebaseApp,
  auth as firebaseAuth,
  db as firestoreDb,
  storage as firebaseStorage,
  analytics as firebaseAnalytics,
};

export interface GoogleUserInfo {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  photoURL: string;
}

export function mapFirebaseUser(user: User): GoogleUserInfo {
  const displayName = (user.displayName || '').trim();
  const parts = displayName ? displayName.split(/\s+/) : [];
  const emailPrefix = (user.email || 'membre').split('@')[0].replace(/[._-]+/g, ' ').trim();
  const fallbackFirst = emailPrefix ? emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1) : 'Membre';

  return {
    uid: user.uid,
    email: (user.email || '').trim().toLowerCase(),
    firstName: parts[0] || fallbackFirst,
    lastName: parts.slice(1).join(' '),
    displayName: displayName || fallbackFirst,
    photoURL: user.photoURL || '',
  };
}

/**
 * Lance la connexion Google (popup sur ordinateur, bascule automatique en redirection
 * si la fenêtre popup est bloquée sur téléphone / Safari).
 */
export async function signInWithGoogle(): Promise<GoogleUserInfo | null> {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return mapFirebaseUser(result.user);
  } catch (err: any) {
    const code = err?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export const ADMIN_EMAIL = 'pointalex82@gmail.com';

/**
 * Vérifie (ou demande) la connexion Google du compte administrateur.
 * Indispensable pour les suppressions définitives (règles Firestore : delete réservé à l'admin).
 * En mode local (sans Firebase), retourne true.
 */
export async function ensureAdminGoogleAuth(): Promise<boolean> {
  if (!isFirebaseConfigured || !auth) return true;
  if (auth.currentUser?.email?.toLowerCase() === ADMIN_EMAIL) return true;
  try {
    const info = await signInWithGoogle();
    return !!info && info.email === ADMIN_EMAIL;
  } catch {
    return false;
  }
}

/** Récupère le résultat si l'utilisateur revient d'une redirection Google sur mobile. */
export async function checkGoogleRedirectResult(): Promise<GoogleUserInfo | null> {
  if (!isFirebaseConfigured || !auth) return null;
  try {
    const result = await getRedirectResult(auth);
    return result?.user ? mapFirebaseUser(result.user) : null;
  } catch (err) {
    console.warn('[SIKA Firebase] Erreur redirect Google :', err);
    return null;
  }
}

export function onFirebaseAuthChange(cb: (user: GoogleUserInfo | null) => void): () => void {
  if (!isFirebaseConfigured || !auth) return () => { };
  return onAuthStateChanged(auth, (u) => cb(u ? mapFirebaseUser(u) : null));
}

export async function signOutFirebase(): Promise<void> {
  if (!isFirebaseConfigured || !auth) return;
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
}

/**
 * Envoie une image (data URL) vers Firebase Storage si configuré.
 * Retombe automatiquement sur la data URL compressée si Storage n'est pas actif.
 */
export async function uploadDataUrlToStorage(path: string, dataUrl: string): Promise<string> {
  if (!storage || !dataUrl.startsWith('data:')) return dataUrl;
  try {
    const storageRef = ref(storage, path);
    await uploadString(storageRef, dataUrl, 'data_url');
    return await getDownloadURL(storageRef);
  } catch (err) {
    console.warn('[SIKA Storage] Fallback local dataUrl :', err);
    return dataUrl;
  }
}
