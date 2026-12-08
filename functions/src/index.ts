import { createHash, randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import type { Request, Response } from 'express';

initializeApp();
const db = getFirestore();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_CATEGORIES = new Set([
  'Feature suggestion',
  'Bug report',
  'UI / UX improvement',
  "Something I'd love to see",
  'General feedback',
]);
const SCREENSHOT_PATH_REGEX = /^feedback-screenshots\/[a-zA-Z0-9-]{8,128}\/[^/]{1,80}$/;

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function getClientIpHash(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || 'unknown';
  return sha256(rawIp);
}

async function verifyOptionalAppCheck(req: Request): Promise<boolean> {
  const enforce = process.env.ENFORCE_APP_CHECK === 'true';
  const token = req.header('X-Firebase-AppCheck');

  if (!token) {
    return !enforce;
  }

  try {
    await getAppCheck().verifyToken(token);
    return true;
  } catch {
    return !enforce;
  }
}

async function checkRateLimit(
  bucket: string,
  ipHash: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  const ref = db.collection('_rateLimits').doc(`${bucket}_${ipHash}`);
  const now = Date.now();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data();

    if (!data || typeof data.windowStart !== 'number' || now - data.windowStart > windowMs) {
      tx.set(ref, { windowStart: now, count: 1, updatedAt: FieldValue.serverTimestamp() });
      return true;
    }

    const nextCount = Number(data.count || 0) + 1;
    if (nextCount > maxRequests) {
      return false;
    }

    tx.update(ref, { count: nextCount, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
}

function setCorsHeaders(res: Response): void {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, X-Firebase-AppCheck');
}

export const submitWishlist = onRequest(
  { region: 'us-central1', cors: true },
  async (req, res) => {
    setCorsHeaders(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const appCheckOk = await verifyOptionalAppCheck(req);
    if (!appCheckOk) {
      res.status(401).json({ error: 'App verification failed.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const normalizedEmail = rawEmail.toLowerCase();

    if (
      normalizedEmail.length < 5 ||
      normalizedEmail.length > 254 ||
      !EMAIL_REGEX.test(normalizedEmail)
    ) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const ipHash = getClientIpHash(req);
    const allowed = await checkRateLimit('wishlist', ipHash, 10, 10 * 60 * 1000);
    if (!allowed) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
      return;
    }

    const emailHash = sha256(normalizedEmail);
    const docRef = db.collection('wishlist').doc(emailHash);
    const existing = await docRef.get();

    if (existing.exists) {
      res.status(200).json({
        status: 'duplicate',
        message: "You're already on the list! Thanks for following the HomeMate journey.",
      });
      return;
    }

    const source =
      typeof body.source === 'string' && body.source.trim()
        ? body.source.trim().slice(0, 64)
        : 'website-hero-wishlist';

    await docRef.set({
      email: rawEmail,
      normalizedEmail,
      createdAt: FieldValue.serverTimestamp(),
      source,
      status: 'pending',
    });

    res.status(201).json({
      status: 'created',
      message: "You're on the list!",
    });
  }
);

export const submitFeedback = onRequest(
  { region: 'us-central1', cors: true },
  async (req, res) => {
    setCorsHeaders(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const appCheckOk = await verifyOptionalAppCheck(req);
    if (!appCheckOk) {
      res.status(401).json({ error: 'App verification failed.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const optionalEmailRaw =
      typeof body.optionalEmail === 'string' ? body.optionalEmail.trim().toLowerCase() : '';
    const screenshotPath =
      typeof body.screenshotPath === 'string' && body.screenshotPath.trim()
        ? body.screenshotPath.trim()
        : null;

    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Please choose a valid feedback category.' });
      return;
    }

    if (message.length < 8 || message.length > 3000) {
      res.status(400).json({ error: 'Feedback message must be between 8 and 3,000 characters.' });
      return;
    }

    if (
      optionalEmailRaw &&
      (optionalEmailRaw.length > 254 || !EMAIL_REGEX.test(optionalEmailRaw))
    ) {
      res.status(400).json({ error: 'Optional reply email is invalid.' });
      return;
    }

    if (screenshotPath && !SCREENSHOT_PATH_REGEX.test(screenshotPath)) {
      res.status(400).json({ error: 'Invalid screenshot reference.' });
      return;
    }

    const ipHash = getClientIpHash(req);
    const allowed = await checkRateLimit('feedback', ipHash, 6, 10 * 60 * 1000);
    if (!allowed) {
      res.status(429).json({ error: 'Too many feedback submissions. Please try again later.' });
      return;
    }

    const submissionId =
      typeof body.submissionId === 'string' && /^[a-zA-Z0-9-]{8,128}$/.test(body.submissionId)
        ? body.submissionId
        : randomUUID();

    const source =
      typeof body.source === 'string' && body.source.trim()
        ? body.source.trim().slice(0, 64)
        : 'website-feedback-form';

    const batch = db.batch();
    batch.set(db.collection('feedback').doc(submissionId), {
      category,
      message,
      screenshotPath,
      screenshotUrl: null,
      hasContactEmail: Boolean(optionalEmailRaw),
      createdAt: FieldValue.serverTimestamp(),
      source,
      status: 'new',
    });

    if (optionalEmailRaw) {
      batch.set(db.collection('feedback_contacts').doc(submissionId), {
        feedbackId: submissionId,
        optionalEmail: optionalEmailRaw,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();

    res.status(201).json({
      status: 'submitted',
      message: 'Thank you for helping us improve HomeMate.',
    });
  }
);
