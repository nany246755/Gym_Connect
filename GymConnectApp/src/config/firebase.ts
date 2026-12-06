
import { initializeApp, getApp, getApps } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// The Firebase web and native entry points each provide their own persistence adapter.
const platformAuth = FirebaseAuth as typeof FirebaseAuth & {
  browserLocalPersistence: FirebaseAuth.Persistence;
};

// Firebase configuration
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Validate required configuration
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error("Firebase configuration is missing.");
}

// Initialize Firebase once
const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

// Initialize Authentication
function createAuth(): FirebaseAuth.Auth {
  if (Platform.OS === "web") {
    return FirebaseAuth.getAuth(app);
  }

  try {
    return FirebaseAuth.initializeAuth(app, {
      persistence: platformAuth.getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (
      (error as { code?: string }).code ===
      "auth/already-initialized"
    ) {
      return FirebaseAuth.getAuth(app);
    }

    throw error;
  }
}

// Export Authentication
export const auth = createAuth();

// Remember Me stores only the Firebase session, never the password.
export function setSessionPersistence(remember: boolean): Promise<void> {
  if (!remember) return FirebaseAuth.setPersistence(auth, FirebaseAuth.inMemoryPersistence);
  if (Platform.OS === "web") {
    return FirebaseAuth.setPersistence(auth, platformAuth.browserLocalPersistence);
  }
  return FirebaseAuth.setPersistence(auth, platformAuth.getReactNativePersistence(AsyncStorage));
}

// Export Firestore database
export const db = getFirestore(app);

export default app;
