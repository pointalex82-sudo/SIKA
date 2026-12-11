import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { firestoreDb, isFirebaseConfigured } from './firebase';
import { Account, Artisan, OrderCRM, ProviderApplication } from '../types';
import type { ChatThread, StoredReview } from './chatService';

const COLLECTIONS = {
  users: 'users',
  artisans: 'artisans',
  applications: 'provider_applications',
  threads: 'chat_threads',
  reviews: 'reviews',
  bookings: 'bookings',
} as const;

/** Nettoie récursivement les clés `undefined` car Firestore refuse `undefined`. */
function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((v) => stripUndefined(v)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return input;
}

export async function saveUserToFirestore(account: Account): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, COLLECTIONS.users, account.id), stripUndefined(account), { merge: true });
  } catch (e) {
    console.warn('[SIKA Firestore] saveUser error', e);
  }
}

export async function saveArtisanToFirestore(artisan: Artisan): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, COLLECTIONS.artisans, artisan.id), stripUndefined(artisan), { merge: true });
  } catch (e) {
    console.warn('[SIKA Firestore] saveArtisan error', e);
  }
}

export async function removeArtisanFromFirestore(artisanId: string): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await deleteDoc(doc(firestoreDb, COLLECTIONS.artisans, artisanId));
  } catch (e) {
    console.warn('[SIKA Firestore] removeArtisan error', e);
  }
}

export async function saveApplicationToFirestore(app: ProviderApplication): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, COLLECTIONS.applications, app.id), stripUndefined(app), { merge: true });
  } catch (e) {
    console.warn('[SIKA Firestore] saveApplication error', e);
  }
}

export async function saveThreadToFirestore(thread: ChatThread): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, COLLECTIONS.threads, thread.id), stripUndefined(thread), { merge: true });
  } catch (e) {
    console.warn('[SIKA Firestore] saveThread error', e);
  }
}

export async function saveReviewToFirestore(review: StoredReview): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, COLLECTIONS.reviews, review.id), stripUndefined(review), { merge: true });
  } catch (e) {
    console.warn('[SIKA Firestore] saveReview error', e);
  }
}

export async function saveBookingToFirestore(order: OrderCRM): Promise<void> {
  if (!isFirebaseConfigured || !firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, COLLECTIONS.bookings, order.id), stripUndefined(order), { merge: true });
  } catch (e) {
    console.warn('[SIKA Firestore] saveBooking error', e);
  }
}

/**
 * Supprime définitivement une Maison du Cloud : fiche publique, dossier prestataire et compte.
 * Nécessite d'être connecté avec le compte Google administrateur (règles Firestore).
 */
export async function deleteHouseFromFirestore(params: {
  artisanId: string;
  applicationId?: string;
  accountId?: string;
}): Promise<boolean> {
  if (!isFirebaseConfigured || !firestoreDb) return true;
  try {
    await deleteDoc(doc(firestoreDb, COLLECTIONS.artisans, params.artisanId));
    if (params.applicationId) {
      await deleteDoc(doc(firestoreDb, COLLECTIONS.applications, params.applicationId));
    }
    if (params.accountId) {
      await deleteDoc(doc(firestoreDb, COLLECTIONS.users, params.accountId));
    }
    return true;
  } catch (e) {
    console.warn('[SIKA Firestore] deleteHouse error', e);
    return false;
  }
}

export function subscribeFirestoreArtisans(
  cb: (artisans: Artisan[], removedIds: string[]) => void
): () => void {
  if (!isFirebaseConfigured || !firestoreDb) return () => {};
  return onSnapshot(
    collection(firestoreDb, COLLECTIONS.artisans),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Artisan);
      const removedIds = snap
        .docChanges()
        .filter((c) => c.type === 'removed')
        .map((c) => c.doc.id);
      cb(list, removedIds);
    },
    (err) => console.warn('[SIKA Firestore] artisans listener error', err)
  );
}

export function subscribeFirestoreApplications(cb: (apps: ProviderApplication[]) => void): () => void {
  if (!isFirebaseConfigured || !firestoreDb) return () => {};
  return onSnapshot(
    collection(firestoreDb, COLLECTIONS.applications),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as ProviderApplication)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      cb(list);
    },
    (err) => console.warn('[SIKA Firestore] applications listener error', err)
  );
}

export function subscribeFirestoreUsers(cb: (accounts: Account[]) => void): () => void {
  if (!isFirebaseConfigured || !firestoreDb) return () => {};
  return onSnapshot(
    collection(firestoreDb, COLLECTIONS.users),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Account);
      cb(list);
    },
    (err) => console.warn('[SIKA Firestore] users listener error', err)
  );
}

export function subscribeFirestoreThreads(cb: (threads: ChatThread[]) => void): () => void {
  if (!isFirebaseConfigured || !firestoreDb) return () => {};
  return onSnapshot(
    collection(firestoreDb, COLLECTIONS.threads),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as ChatThread)
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      cb(list);
    },
    (err) => console.warn('[SIKA Firestore] threads listener error', err)
  );
}

export function subscribeFirestoreReviews(cb: (reviews: StoredReview[]) => void): () => void {
  if (!isFirebaseConfigured || !firestoreDb) return () => {};
  return onSnapshot(
    collection(firestoreDb, COLLECTIONS.reviews),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as StoredReview);
      cb(list);
    },
    (err) => console.warn('[SIKA Firestore] reviews listener error', err)
  );
}

export function subscribeFirestoreBookings(cb: (bookings: OrderCRM[]) => void): () => void {
  if (!isFirebaseConfigured || !firestoreDb) return () => {};
  return onSnapshot(
    collection(firestoreDb, COLLECTIONS.bookings),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as OrderCRM);
      cb(list);
    },
    (err) => console.warn('[SIKA Firestore] bookings listener error', err)
  );
}

export async function fetchAllFirestoreUsers(): Promise<Account[]> {
  if (!isFirebaseConfigured || !firestoreDb) return [];
  try {
    const snap = await getDocs(collection(firestoreDb, COLLECTIONS.users));
    return snap.docs.map((d) => d.data() as Account);
  } catch {
    return [];
  }
}

