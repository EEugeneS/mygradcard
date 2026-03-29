import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as FirebaseAuth from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_FIREBASE_API_KEY. Add Firebase env vars to apps/mobile/.env and restart Expo."
  );
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const auth =
  Platform.OS === "web"
    ? getAuth(app)
    : (() => {
        const getReactNativePersistence = (FirebaseAuth as any)
          .getReactNativePersistence as
          | ((storage: unknown) => unknown)
          | undefined;

        try {
          if (!getReactNativePersistence) {
            return getAuth(app);
          }

          return initializeAuth(app, {
            persistence: getReactNativePersistence(ReactNativeAsyncStorage) as any,
          });
        } catch (error) {
          const authError = error as { code?: string };
          if (authError?.code === "auth/already-initialized") {
            return getAuth(app);
          }
          throw error;
        }
      })();

export { auth };
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;