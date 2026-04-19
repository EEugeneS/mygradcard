import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function getProjectId() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!projectId) {
    throw new Error("Missing FIREBASE_PROJECT_ID (or NEXT_PUBLIC_FIREBASE_PROJECT_ID fallback).");
  }

  return projectId;
}

function getServiceAccountCredentials() {
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!clientEmail || !privateKey) {
    throw new Error(
      "Missing FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL or FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY."
    );
  }

  return {
    projectId: getProjectId(),
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, "\n"),
  };
}

function getFirestoreAdmin() {
  if (getApps().length === 0) {
    const credentials = getServiceAccountCredentials();

    initializeApp({
      credential: cert(credentials),
      projectId: credentials.projectId,
    });
  }

  return getFirestore();
}

export async function writeFirestoreDocument(
  collectionName: string,
  documentId: string,
  data: Record<string, unknown>
) {
  if (!collectionName.trim()) {
    throw new Error("collectionName is required.");
  }

  if (!documentId.trim()) {
    throw new Error("documentId is required.");
  }

  const db = getFirestoreAdmin();

  await db.collection(collectionName).doc(documentId).set(data, { merge: true });
}