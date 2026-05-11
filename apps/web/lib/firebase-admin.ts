import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function getProjectId(): string {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error('Missing FIREBASE_PROJECT_ID (or NEXT_PUBLIC_FIREBASE_PROJECT_ID fallback).');
  }

  return projectId;
}

function getServiceAccountCredentials() {
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!clientEmail || !privateKey) {
    throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL or FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY.');
  }

  return {
    projectId: getProjectId(),
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, '\n'),
  };
}

function getAdminApp() {
  if (getApps().length === 0) {
    const credentials = getServiceAccountCredentials();
    initializeApp({
      credential: cert(credentials),
      projectId: credentials.projectId,
    });
  }

  return getApps()[0];
}

export function getAdminAuthClient() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}
