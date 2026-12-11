import { ChatMessage } from '../types';
import { broadcastBackendSync } from './backendService';
import { deleteReviewFromFirestore, saveReviewToFirestore, saveThreadToFirestore } from './firestoreService';

export interface ChatThread {
  id: string; // `${clientId}__${artisanId}`
  clientId: string;
  clientName: string;
  artisanId: string;
  artisanName: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface StoredReview {
  id: string;
  artisanId: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  service: string;
}

const CHAT_KEY = 'sika_chat_threads';
const REVIEWS_KEY = 'sika_reviews';

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    broadcastBackendSync();
  } catch {
    // ignore storage errors
  }
}

export function getThreadId(clientId: string, artisanId: string): string {
  return `${clientId}__${artisanId}`;
}

export function getAllThreads(): ChatThread[] {
  return readJSON<ChatThread[]>(CHAT_KEY, []);
}

export function getThread(clientId: string, artisanId: string): ChatThread | undefined {
  const id = getThreadId(clientId, artisanId);
  return getAllThreads().find((t) => t.id === id);
}

export function getThreadsForArtisan(artisanId: string): ChatThread[] {
  return getAllThreads()
    .filter((t) => t.artisanId === artisanId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function appendThreadMessage(params: {
  clientId: string;
  clientName: string;
  artisanId: string;
  artisanName: string;
  message: ChatMessage;
}): ChatThread {
  const threads = getAllThreads();
  const id = getThreadId(params.clientId, params.artisanId);
  const existing = threads.find((t) => t.id === id);
  const now = new Date().toISOString();

  const updated: ChatThread = existing
    ? {
        ...existing,
        clientName: params.clientName || existing.clientName,
        artisanName: params.artisanName || existing.artisanName,
        messages: [...existing.messages, params.message],
        updatedAt: now,
      }
    : {
        id,
        clientId: params.clientId,
        clientName: params.clientName,
        artisanId: params.artisanId,
        artisanName: params.artisanName,
        messages: [params.message],
        updatedAt: now,
      };

  const next = [updated, ...threads.filter((t) => t.id !== id)];
  writeJSON(CHAT_KEY, next);
  void saveThreadToFirestore(updated);
  return updated;
}

export function hydrateThreadsFromCloud(cloudThreads: ChatThread[]) {
  if (!cloudThreads.length) return;
  const local = getAllThreads();
  const byId = new Map<string, ChatThread>();
  local.forEach((t) => byId.set(t.id, t));
  cloudThreads.forEach((ct) => {
    const existing = byId.get(ct.id);
    if (!existing || (ct.updatedAt || '') >= (existing.updatedAt || '')) {
      byId.set(ct.id, ct);
    }
  });
  writeJSON(CHAT_KEY, Array.from(byId.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
}

export function getAllReviews(): StoredReview[] {
  return readJSON<StoredReview[]>(REVIEWS_KEY, []);
}

export function getReviewsForArtisan(artisanId: string): StoredReview[] {
  return getAllReviews().filter((r) => r.artisanId === artisanId);
}

export function addArtisanReview(review: StoredReview): StoredReview[] {
  const all = getAllReviews();
  const next = [review, ...all];
  writeJSON(REVIEWS_KEY, next);
  void saveReviewToFirestore(review);
  return next.filter((r) => r.artisanId === review.artisanId);
}

export async function removeArtisanReview(reviewId: string): Promise<boolean> {
  const ok = await deleteReviewFromFirestore(reviewId);
  if (!ok) return false;
  const next = getAllReviews().filter((r) => r.id !== reviewId);
  writeJSON(REVIEWS_KEY, next);
  return true;
}

export function hydrateReviewsFromCloud(cloudReviews: StoredReview[]) {
  writeJSON(REVIEWS_KEY, cloudReviews);
}

