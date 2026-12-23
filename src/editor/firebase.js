import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential, signInWithPopup } from "firebase/auth";
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from "firebase/firestore/lite";

// לבדיקה מקומית: npm run dev:emulator
const emulatorHost = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST;
export const usesEmulator = Boolean(emulatorHost);

async function loadConfig() {
  if (emulatorHost) return { projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, apiKey: "demo" };
  // Firebase Hosting מגיש את הגדרות הפרויקט בכתובת הזו, גם באתר החי וגם ב-preview
  const res = await fetch("/__/firebase/init.json");
  if (!res.ok) throw new Error(`Firebase config: HTTP ${res.status}`);
  return res.json();
}

let connection = null;
export function connect() {
  connection ??= loadConfig()
    .then((config) => {
      const app = initializeApp(config);
      const auth = getAuth(app);
      const db = getFirestore(app);
      auth.languageCode = "he";
      if (emulatorHost) {
        const [host, port] = emulatorHost.split(":");
        connectFirestoreEmulator(db, host, Number(port));
        connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      }
      return { auth, db };
    })
    .catch((error) => {
      connection = null;
      throw error;
    });
  return connection;
}

export async function signIn(testEmail) {
  const { auth } = await connect();
  if (usesEmulator && testEmail) {
    const token = JSON.stringify({ sub: testEmail, email: testEmail, email_verified: true });
    return signInWithCredential(auth, GoogleAuthProvider.credential(token));
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, provider);
}

// מי שמורשה לערוך: יש לו מסמך באוסף editors, והמזהה של המסמך הוא כתובת המייל שלו (firestore.rules)
export async function isEditor(db, email) {
  try {
    return (await getDoc(doc(db, "editors", email.toLowerCase()))).exists();
  } catch (error) {
    if (error.code === "permission-denied") return false;
    throw error;
  }
}
