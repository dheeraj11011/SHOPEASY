

const fs = require("fs");
const path = require("path");
const {
  initializeApp,
  getApps,
  cert,
  applicationDefault,
} = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const serviceAccountPath = path.join(__dirname, "serviceAccountKey.json");

const getServiceAccount = () => {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    return {
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }

  if (fs.existsSync(serviceAccountPath)) {
    return require(serviceAccountPath);
  }

  return null;
};

const isConfigured = () =>
  getApps().length > 0 ||
  Boolean(getServiceAccount()) ||
  Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);

const auth = () => {
  const existingApps = getApps();
  const firebaseApp = existingApps[0] || (() => {
    const serviceAccount = getServiceAccount();
    if (serviceAccount) {
      return initializeApp({ credential: cert(serviceAccount) });
    }
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      return initializeApp({ credential: applicationDefault() });
    }
    throw new Error("Firebase Admin credentials are not configured.");
  })();

  return getAuth(firebaseApp);
};

module.exports = { auth, isConfigured };
