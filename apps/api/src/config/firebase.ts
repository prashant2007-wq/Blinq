import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { HttpError } from "../middleware/errorHandler.js";

let firebaseApp: App | null = null;
let hasServiceAccount = false;

function getFirebaseApp(): App {
  if (firebaseApp) return firebaseApp;

  const existing = getApps()[0];
  if (existing) {
    firebaseApp = existing;
    hasServiceAccount = Boolean(
      process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY,
    );
    return firebaseApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId) {
    throw new HttpError(
      503,
      "FIREBASE_PROJECT_ID is not configured on the API server",
      "AUTH_NOT_CONFIGURED",
    );
  }

  if (clientEmail && privateKey && !privateKey.includes("REPLACE_WITH_KEY")) {
    hasServiceAccount = true;
    firebaseApp = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  } else {
    hasServiceAccount = false;
    firebaseApp = initializeApp({ projectId });
  }

  return firebaseApp;
}

/** Verifies a Firebase ID token from the client and returns its decoded claims. */
export async function verifyFirebaseToken(idToken: string): Promise<DecodedIdToken> {
  const app = getFirebaseApp();
  try {
    return await getAuth(app).verifyIdToken(idToken, hasServiceAccount);
  } catch {
    throw new HttpError(401, "Invalid or expired authentication token", "UNAUTHORIZED");
  }
}

/** Mints a short-lived Firebase custom token so a QR-linked desktop browser can sign in. */
export async function createFirebaseCustomToken(uid: string): Promise<string> {
  const app = getFirebaseApp();
  if (!hasServiceAccount) {
    throw new HttpError(
      503,
      "Firebase Admin service-account key is required in apps/api/.env for QR custom token sign-in",
      "SERVICE_ACCOUNT_REQUIRED",
    );
  }
  try {
    return await getAuth(app).createCustomToken(uid);
  } catch {
    throw new HttpError(500, "Failed to mint QR sign-in token", "QR_TOKEN_FAILED");
  }
}
