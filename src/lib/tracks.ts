import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_TYPE, type Track, type TrackFields } from '../types';

const tracksCollection = collection(db, 'tracks');

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function toTrack(snapshot: QueryDocumentSnapshot<DocumentData>): Track {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    title: typeof data.title === 'string' ? data.title : 'Untitled',
    artist: typeof data.artist === 'string' && data.artist ? data.artist : 'Unknown artist',
    type: typeof data.type === 'string' && data.type ? data.type : DEFAULT_TYPE,
    bpm: typeof data.bpm === 'number' ? data.bpm : null,
    musicalKey: typeof data.musicalKey === 'string' ? data.musicalKey : '',
    youtubeId: typeof data.youtubeId === 'string' ? data.youtubeId : '',
    youtubeUrl: typeof data.youtubeUrl === 'string' ? data.youtubeUrl : '',
    customThumbnail: typeof data.customThumbnail === 'string' ? data.customThumbnail : '',
    durationSec: typeof data.durationSec === 'number' ? data.durationSec : null,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
  };
}

export function subscribeTracks(
  onTracks: (tracks: Track[]) => void,
  onError: (error: Error) => void,
): () => void {
  const tracksQuery = query(tracksCollection, orderBy('createdAt', 'desc'));
  return onSnapshot(
    tracksQuery,
    (snapshot) => {
      const tracks = snapshot.docs.map(toTrack);
      tracks.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onTracks(tracks);
    },
    (error) => onError(error),
  );
}

export async function createTrack(fields: TrackFields, curatorUid: string): Promise<string> {
  const docRef = await addDoc(tracksCollection, {
    ...fields,
    durationSec: null,
    createdBy: curatorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateTrack(trackId: string, fields: TrackFields): Promise<void> {
  await updateDoc(doc(db, 'tracks', trackId), {
    title: fields.title,
    artist: fields.artist,
    type: fields.type,
    bpm: fields.bpm,
    musicalKey: fields.musicalKey,
    customThumbnail: fields.customThumbnail,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTrack(trackId: string): Promise<void> {
  await deleteDoc(doc(db, 'tracks', trackId));
}

/** Duration isn't part of YouTube's oEmbed response, so it's learned lazily from the player. */
export async function cacheTrackDuration(trackId: string, durationSec: number): Promise<void> {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return;
  await updateDoc(doc(db, 'tracks', trackId), { durationSec: Math.round(durationSec) });
}

const FIREBASE_ERROR_MESSAGES: Record<string, string> = {
  'permission-denied':
    "Your curator access couldn't be verified. Sign in again, then retry.",
  unavailable: "Can't reach the library right now. Check your connection and try again.",
  'not-found': 'This track was already removed from the library.',
  'failed-precondition': 'The library needs a moment to get ready. Try again shortly.',
  unauthenticated: 'Your session has expired. Sign in again to continue.',
  'invalid-argument': 'Some of those details look off. Check the form and try again.',
};

export function friendlyFirestoreError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code).replace('firestore/', '')
      : '';
  return FIREBASE_ERROR_MESSAGES[code] || 'Something went wrong while saving. Please try again.';
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'That email and password combination is incorrect.',
  'auth/invalid-login-credentials': 'That email and password combination is incorrect.',
  'auth/wrong-password': 'That email and password combination is incorrect.',
  'auth/user-not-found': 'No curator account exists for that email.',
  'auth/invalid-email': 'That email address looks incomplete.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Take a short break, then try again.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
  'auth/popup-blocked': 'Your browser blocked the sign-in popup. Allow popups and try again.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
  'auth/operation-not-allowed': "That sign-in method isn't enabled for this Firebase project yet.",
  'auth/unauthorized-domain':
    "This website's domain isn't authorized for sign-in in Firebase Authentication yet.",
  'auth/network-request-failed': "Couldn't reach the sign-in service. Check your connection.",
  'auth/configuration-not-found': 'Enable Authentication in your Firebase project first.',
};

export function friendlyAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  return AUTH_ERROR_MESSAGES[code] || 'Sign-in failed. Please try again.';
}
