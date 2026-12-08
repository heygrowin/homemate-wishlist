const PLACEHOLDER_PREFIXES = ['your-', '000000', '1:000000'];

function isPlaceholder(value: string | undefined): boolean {
  if (!value || !value.trim()) return true;
  return PLACEHOLDER_PREFIXES.some((prefix) => value.trim().startsWith(prefix));
}

export const useEmulator =
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (useEmulator ? 'demo-api-key' : ''),
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    (useEmulator ? 'demo-homemate.firebaseapp.com' : ''),
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    (useEmulator ? 'demo-homemate' : ''),
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    (useEmulator ? 'demo-homemate.appspot.com' : ''),
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    (useEmulator ? '1234567890' : ''),
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    (useEmulator ? '1:1234567890:web:demo' : ''),
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || undefined,
};

export function isFirebaseConfigured(): boolean {
  if (useEmulator) return true;
  return (
    !isPlaceholder(firebaseConfig.apiKey) &&
    !isPlaceholder(firebaseConfig.projectId) &&
    !isPlaceholder(firebaseConfig.appId)
  );
}

export function getFunctionsBaseUrl(): string {
  const configured = import.meta.env.VITE_FUNCTIONS_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (useEmulator) {
    return `http://127.0.0.1:5001/${firebaseConfig.projectId}/us-central1`;
  }
  return '';
}
