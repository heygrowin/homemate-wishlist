import {
  getFirebaseServicesAsync,
  resolveAppCheckHeader,
} from '../lib/firebase';
import {
  getFunctionsBaseUrl,
  isFirebaseConfigured,
} from '../lib/firebaseConfig';
import {
  FeedbackCategory,
  isValidEmail,
  isValidFeedbackCategory,
  normalizeEmail,
  sanitizeFilename,
  sha256Hex,
  validateScreenshotFile,
} from '../utils/validation';

export interface WishlistSubmissionResult {
  status: 'created' | 'duplicate';
  message: string;
  mode: 'functions' | 'firestore' | 'unconfigured';
}

export interface FeedbackSubmissionInput {
  category: FeedbackCategory;
  message: string;
  optionalEmail?: string;
  screenshotFile?: File | null;
  honeypot?: string;
}

export interface FeedbackSubmissionResult {
  status: 'submitted';
  message: string;
  mode: 'functions' | 'firestore' | 'unconfigured';
}

export interface AdminWishlistRecord {
  id: string;
  email: string;
  normalizedEmail: string;
  source: string;
  status: string;
  createdAt: string | null;
}

export interface AdminFeedbackRecord {
  id: string;
  category: string;
  message: string;
  hasContactEmail: boolean;
  optionalEmail: string | null;
  screenshotPath: string | null;
  screenshotUrl: string | null;
  source: string;
  status: string;
  createdAt: string | null;
}

// Lightweight client-side throttle to prevent accidental double-clicks or rapid spam
let lastWishlistAttemptAt = 0;
let lastFeedbackAttemptAt = 0;

function formatTimestamp(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export async function submitWishlistEmail(
  rawEmail: string,
  honeypot = ''
): Promise<WishlistSubmissionResult> {
  if (honeypot.trim().length > 0) {
    // Silent neutral reject for automated bots filling hidden honeypot fields
    throw new Error('Unable to process submission at this time.');
  }

  const normalized = normalizeEmail(rawEmail);
  if (!isValidEmail(normalized)) {
    throw new Error('Please enter a valid email address.');
  }

  const now = Date.now();
  if (now - lastWishlistAttemptAt < 600) {
    throw new Error('Please wait a moment before submitting again.');
  }
  lastWishlistAttemptAt = now;

  if (!isFirebaseConfigured()) {
    if (import.meta.env.DEV) {
      console.warn('[HomeMate] Wishlist submission skipped: Firebase environment variables are not configured.');
    }
    throw new Error('Early access registration is temporarily unavailable. Please try again shortly.');
  }

  const functionsBase = getFunctionsBaseUrl();
  if (functionsBase) {
    const appCheckHeaders = await resolveAppCheckHeader();
    const res = await fetch(`${functionsBase}/submitWishlist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...appCheckHeaders,
      },
      body: JSON.stringify({
        email: rawEmail.trim(),
        source: 'website-hero-wishlist',
        honeypot,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: 'created' | 'duplicate';
      message?: string;
      error?: string;
    };

    if (!res.ok) {
      throw new Error(data.error || data.message || 'Could not register your email right now.');
    }

    return {
      status: data.status === 'duplicate' ? 'duplicate' : 'created',
      message:
        data.message ||
        (data.status === 'duplicate'
          ? "You're already on the list! Thanks for following the HomeMate journey."
          : "You're on the list!"),
      mode: 'functions',
    };
  }

  // Direct Firestore mode (when Cloud Functions URL is not configured)
  const services = await getFirebaseServicesAsync();
  if (!services) {
    if (import.meta.env.DEV) {
      console.warn('[HomeMate] Firebase service unavailable during wishlist submission.');
    }
    throw new Error('Early access registration is temporarily unavailable. Please try again shortly.');
  }

  const { doc, serverTimestamp, setDoc } = await import('firebase/firestore');
  const emailHash = await sha256Hex(normalized);
  try {
    await setDoc(doc(services.db, 'wishlist', emailHash), {
      email: rawEmail.trim(),
      normalizedEmail: normalized,
      createdAt: serverTimestamp(),
      source: 'website-hero-wishlist',
      status: 'pending',
    });

    return {
      status: 'created',
      message: "You're on the list!",
      mode: 'firestore',
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied') {
      // Deterministic hash document already exists (update is denied for public visitors)
      return {
        status: 'duplicate',
        message: "You're already on the list! Thanks for following the HomeMate journey.",
        mode: 'firestore',
      };
    }
    throw new Error('Something went wrong saving your registration. Please try again.');
  }
}

export async function submitCommunityFeedback(
  input: FeedbackSubmissionInput
): Promise<FeedbackSubmissionResult> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('Unable to process submission at this time.');
  }

  if (!isValidFeedbackCategory(input.category)) {
    throw new Error('Please choose a feedback category.');
  }

  const trimmedMessage = input.message.trim();
  if (trimmedMessage.length < 8) {
    throw new Error('Please share a bit more detail (at least 8 characters).');
  }
  if (trimmedMessage.length > 3000) {
    throw new Error('Feedback message must be under 3,000 characters.');
  }

  const trimmedEmail = input.optionalEmail?.trim() || '';
  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    throw new Error('Please enter a valid contact email or leave it blank.');
  }

  if (input.screenshotFile) {
    const fileError = validateScreenshotFile(input.screenshotFile);
    if (fileError) throw new Error(fileError);
  }

  const now = Date.now();
  if (now - lastFeedbackAttemptAt < 800) {
    throw new Error('Please wait a moment before sending another message.');
  }
  lastFeedbackAttemptAt = now;

  if (!isFirebaseConfigured()) {
    if (import.meta.env.DEV) {
      console.warn('[HomeMate] Feedback submission skipped: Firebase environment variables are not configured.');
    }
    throw new Error('Feedback submission is temporarily unavailable right now. Please try again shortly.');
  }

  const services = await getFirebaseServicesAsync();
  if (!services) {
    if (import.meta.env.DEV) {
      console.warn('[HomeMate] Firebase service unavailable during feedback submission.');
    }
    throw new Error('Feedback submission is temporarily unavailable right now. Please try again shortly.');
  }

  const submissionId = crypto.randomUUID();
  let screenshotPath: string | null = null;

  if (input.screenshotFile) {
    const { ref, uploadBytes } = await import('firebase/storage');
    const safeName = sanitizeFilename(input.screenshotFile.name);
    const storagePath = `feedback-screenshots/${submissionId}/${safeName}`;
    const fileRef = ref(services.storage, storagePath);
    await uploadBytes(fileRef, input.screenshotFile, {
      contentType: input.screenshotFile.type,
    });
    screenshotPath = storagePath;
  }

  const functionsBase = getFunctionsBaseUrl();
  if (functionsBase) {
    const appCheckHeaders = await resolveAppCheckHeader();
    const res = await fetch(`${functionsBase}/submitFeedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...appCheckHeaders,
      },
      body: JSON.stringify({
        submissionId,
        category: input.category,
        message: trimmedMessage,
        optionalEmail: trimmedEmail ? normalizeEmail(trimmedEmail) : null,
        screenshotPath,
        source: 'website-feedback-form',
        honeypot: input.honeypot || '',
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      message?: string;
      error?: string;
    };

    if (!res.ok) {
      throw new Error(data.error || data.message || 'Could not send feedback right now.');
    }

    return {
      status: 'submitted',
      message: data.message || 'Thank you for helping us improve HomeMate.',
      mode: 'functions',
    };
  }

  // Direct Firestore mode: store anonymous feedback separately from optional contact email
  const { doc, serverTimestamp, writeBatch } = await import('firebase/firestore');
  const batch = writeBatch(services.db);
  const feedbackRef = doc(services.db, 'feedback', submissionId);
  batch.set(feedbackRef, {
    category: input.category,
    message: trimmedMessage,
    screenshotPath,
    screenshotUrl: null,
    hasContactEmail: Boolean(trimmedEmail),
    createdAt: serverTimestamp(),
    source: 'website-feedback-form',
    status: 'new',
  });

  if (trimmedEmail) {
    const contactRef = doc(services.db, 'feedback_contacts', submissionId);
    batch.set(contactRef, {
      feedbackId: submissionId,
      optionalEmail: normalizeEmail(trimmedEmail),
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();

  return {
    status: 'submitted',
    message: 'Thank you for helping us improve HomeMate.',
    mode: 'firestore',
  };
}

export async function fetchAdminDashboardData(): Promise<{
  wishlist: AdminWishlistRecord[];
  feedback: AdminFeedbackRecord[];
}> {
  const services = await getFirebaseServicesAsync();
  if (!services || !services.auth.currentUser) {
    throw new Error('Authentication required.');
  }

  const [{ collection, getDocs, orderBy, query }, { getDownloadURL, ref }] =
    await Promise.all([
      import('firebase/firestore'),
      import('firebase/storage'),
    ]);

  const [wishlistSnap, feedbackSnap, contactsSnap] = await Promise.all([
    getDocs(query(collection(services.db, 'wishlist'), orderBy('createdAt', 'desc'))),
    getDocs(query(collection(services.db, 'feedback'), orderBy('createdAt', 'desc'))),
    getDocs(collection(services.db, 'feedback_contacts')),
  ]);

  const contactById = new Map<string, string>();
  contactsSnap.forEach((docSnap) => {
    const data = docSnap.data();
    if (typeof data.optionalEmail === 'string') {
      contactById.set(docSnap.id, data.optionalEmail);
    }
  });

  const wishlist: AdminWishlistRecord[] = [];
  wishlistSnap.forEach((docSnap) => {
    const d = docSnap.data();
    wishlist.push({
      id: docSnap.id,
      email: String(d.email || ''),
      normalizedEmail: String(d.normalizedEmail || ''),
      source: String(d.source || 'website'),
      status: String(d.status || 'pending'),
      createdAt: formatTimestamp(d.createdAt),
    });
  });

  const feedbackPromises = feedbackSnap.docs.map(async (docSnap) => {
    const d = docSnap.data();
    const screenshotPath = typeof d.screenshotPath === 'string' ? d.screenshotPath : null;
    let screenshotUrl = typeof d.screenshotUrl === 'string' ? d.screenshotUrl : null;

    if (screenshotPath && !screenshotUrl) {
      try {
        screenshotUrl = await getDownloadURL(ref(services.storage, screenshotPath));
      } catch {
        screenshotUrl = null;
      }
    }

    return {
      id: docSnap.id,
      category: String(d.category || 'General feedback'),
      message: String(d.message || ''),
      hasContactEmail: Boolean(d.hasContactEmail),
      optionalEmail: contactById.get(docSnap.id) ?? null,
      screenshotPath,
      screenshotUrl,
      source: String(d.source || 'website'),
      status: String(d.status || 'new'),
      createdAt: formatTimestamp(d.createdAt),
    } satisfies AdminFeedbackRecord;
  });

  const feedback = await Promise.all(feedbackPromises);
  return { wishlist, feedback };
}

export async function updateFeedbackStatus(
  feedbackId: string,
  status: 'new' | 'reviewed' | 'planned'
): Promise<void> {
  const services = await getFirebaseServicesAsync();
  if (!services || !services.auth.currentUser) {
    throw new Error('Authentication required.');
  }
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(services.db, 'feedback', feedbackId), { status });
}

export async function updateWishlistStatus(
  wishlistId: string,
  status: 'pending' | 'invited'
): Promise<void> {
  const services = await getFirebaseServicesAsync();
  if (!services || !services.auth.currentUser) {
    throw new Error('Authentication required.');
  }
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(services.db, 'wishlist', wishlistId), { status });
}
