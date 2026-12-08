import type { FirebaseApp } from 'firebase/app';
import type { AppCheck } from 'firebase/app-check';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';
import {
  firebaseConfig,
  isFirebaseConfigured,
  useEmulator,
} from './firebaseConfig';

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let authInstance: Auth | null = null;
let appCheckInstance: AppCheck | null = null;

export interface FirebaseServices {
  app: FirebaseApp;
  db: Firestore;
  storage: FirebaseStorage;
  auth: Auth;
  appCheck: AppCheck | null;
}

let initPromise: Promise<FirebaseServices | null> | null = null;

export async function getFirebaseServicesAsync(): Promise<FirebaseServices | null> {
  if (!isFirebaseConfigured()) return null;
  if (appInstance && dbInstance && storageInstance && authInstance) {
    return {
      app: appInstance,
      db: dbInstance,
      storage: storageInstance,
      auth: authInstance,
      appCheck: appCheckInstance,
    };
  }

  if (!initPromise) {
    initPromise = (async () => {
      const [{ getApps, initializeApp }, { getFirestore, connectFirestoreEmulator }, { getStorage, connectStorageEmulator }, { getAuth, connectAuthEmulator }] =
        await Promise.all([
          import('firebase/app'),
          import('firebase/firestore'),
          import('firebase/storage'),
          import('firebase/auth'),
        ]);

      appInstance = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      dbInstance = getFirestore(appInstance);
      storageInstance = getStorage(appInstance);
      authInstance = getAuth(appInstance);

      if (useEmulator) {
        try {
          connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080);
          connectStorageEmulator(storageInstance, '127.0.0.1', 9199);
          connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', {
            disableWarnings: true,
          });
        } catch {
          // Ignore already-connected warnings during HMR
        }
      }

      if (firebaseConfig.measurementId && !useEmulator && typeof window !== 'undefined') {
        try {
          const { getAnalytics, isSupported } = await import('firebase/analytics');
          if (await isSupported()) {
            getAnalytics(appInstance);
          }
        } catch {
          // Ignore analytics errors when blocked by browser privacy tools
        }
      }

      const appCheckKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY?.trim();
      if (appCheckKey && !useEmulator && typeof window !== 'undefined') {
        try {
          const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');
          appCheckInstance = initializeAppCheck(appInstance, {
            provider: new ReCaptchaV3Provider(appCheckKey),
            isTokenAutoRefreshEnabled: true,
          });
        } catch {
          // Ignore re-initialization errors during HMR
        }
      }

      return {
        app: appInstance,
        db: dbInstance,
        storage: storageInstance,
        auth: authInstance,
        appCheck: appCheckInstance,
      };
    })();
  }

  return initPromise;
}

export async function resolveAppCheckHeader(): Promise<Record<string, string>> {
  const services = await getFirebaseServicesAsync();
  if (!services?.appCheck) return {};
  try {
    const { getToken } = await import('firebase/app-check');
    const tokenRes = await getToken(services.appCheck, false);
    if (tokenRes?.token) {
      return { 'X-Firebase-AppCheck': tokenRes.token };
    }
  } catch {
    // Allow graceful degradation if App Check isn't active on local dev
  }
  return {};
}
