import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const PROJECT_ID = process.env.GCLOUD_PROJECT || 'demo-cutroom';
const AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

// Never let the seed script accidentally write to a real Firebase project.
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_EMULATOR_HOST;
process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;
process.env.GCLOUD_PROJECT = PROJECT_ID;

const CURATOR_EMAIL = process.env.CUTROOM_DEMO_EMAIL || 'curator@cutroom.local';
const CURATOR_PASSWORD = process.env.CUTROOM_DEMO_PASSWORD || 'cutroom123';

async function ensureDemoCurator(): Promise<string> {
  const auth = getAuth();
  try {
    const existing = await auth.getUserByEmail(CURATOR_EMAIL);
    return existing.uid;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    if (code !== 'auth/user-not-found') throw error;
    const created = await auth.createUser({
      email: CURATOR_EMAIL,
      password: CURATOR_PASSWORD,
      emailVerified: true,
      displayName: 'Demo Curator',
    });
    return created.uid;
  }
}

async function main(): Promise<void> {
  if (!getApps().length) {
    initializeApp({ projectId: PROJECT_ID });
  }

  const db = getFirestore();
  const curatorUid = await ensureDemoCurator();

  await db.collection('admins').doc(curatorUid).set(
    {
      email: CURATOR_EMAIL,
      addedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  console.log(
    `[seed] Ensured demo curator ${CURATOR_EMAIL} (${CURATOR_PASSWORD}). Library left empty.`,
  );
}

main().catch((error) => {
  console.error('[seed] Failed:', error);
  process.exitCode = 1;
});
