import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { getFirebaseServicesAsync } from '../lib/firebase';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import {
  AdminFeedbackRecord,
  AdminWishlistRecord,
  fetchAdminDashboardData,
  updateFeedbackStatus,
} from '../services/homemateApi';
import { FEEDBACK_CATEGORIES } from '../utils/validation';
import { HomeMateLogo } from './HomeMateLogo';

interface AdminPortalProps {
  onBackToSite: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onBackToSite }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [wishlist, setWishlist] = useState<AdminWishlistRecord[]>([]);
  const [feedback, setFeedback] = useState<AdminFeedbackRecord[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'feedback' | 'wishlist'>('feedback');

  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    let unsub: (() => void) | undefined;
    let active = true;

    (async () => {
      const services = await getFirebaseServicesAsync();
      if (!active) return;
      if (!services) {
        setAuthReady(true);
        return;
      }
      const { onAuthStateChanged } = await import('firebase/auth');
      if (!active) return;
      unsub = onAuthStateChanged(services.auth, (currentUser) => {
        setUser(currentUser);
        setAuthReady(true);
      });
    })();

    return () => {
      active = false;
      unsub?.();
    };
  }, []);

  const loadDashboard = async () => {
    setLoadingData(true);
    setDataError('');
    try {
      const result = await fetchAdminDashboardData();
      setWishlist(result.wishlist);
      setFeedback(result.feedback);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to load records. Ensure this account has admin privileges in Firestore Rules.';
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboard();
    } else {
      setWishlist([]);
      setFeedback([]);
    }
  }, [user]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const services = await getFirebaseServicesAsync();
    if (!services) {
      setAuthError('Firebase is not configured.');
      return;
    }

    setSigningIn(true);
    setAuthError('');
    try {
      const { signInWithEmailAndPassword } = await import('firebase/auth');
      await signInWithEmailAndPassword(services.auth, email.trim(), password);
      setPassword('');
    } catch {
      setAuthError('Invalid credentials or unauthorized account.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    const services = await getFirebaseServicesAsync();
    if (services) {
      const { signOut } = await import('firebase/auth');
      await signOut(services.auth);
    }
  };

  const handleStatusChange = async (
    feedbackId: string,
    nextStatus: 'new' | 'reviewed' | 'planned'
  ) => {
    try {
      await updateFeedbackStatus(feedbackId, nextStatus);
      setFeedback((prev) =>
        prev.map((item) => (item.id === feedbackId ? { ...item, status: nextStatus } : item))
      );
    } catch {
      setDataError('Could not update feedback status.');
    }
  };

  const filteredFeedback =
    categoryFilter === 'All'
      ? feedback
      : feedback.filter((item) => item.category === categoryFilter);

  return (
    <div className="min-h-screen bg-[#161b1a] px-5 py-10 text-[#e4e6e1] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <HomeMateLogo size="sm" />
            <span className="font-mono-label rounded-full border border-white/10 bg-[#1f2322] px-3 py-1 text-[11px] uppercase tracking-wider text-[#9ba39e]">
              Owner Review Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#1f2322] px-4 py-2 text-xs font-medium text-[#e4e6e1] hover:border-[#67c4b1]/45 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to site
            </button>
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#1f2322] px-4 py-2 text-xs font-medium text-[#9ba39e] hover:text-[#e4e6e1] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            )}
          </div>
        </div>

        {!firebaseReady ? (
          <div className="mx-auto mt-16 max-w-md rounded-3xl border border-white/10 bg-[#1f2322] p-8 text-center">
            <Lock className="mx-auto h-8 w-8 text-[#67c4b1]" aria-hidden="true" />
            <h1 className="font-display mt-4 text-xl font-bold">Owner portal unavailable</h1>
            <p className="mt-2 text-sm text-[#9ba39e]">
              Authentication services are currently unavailable. Please verify your project configuration and try again.
            </p>
          </div>
        ) : !authReady ? (
          <div className="flex items-center justify-center py-24 text-sm text-[#9ba39e]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Checking authentication…
          </div>
        ) : !user ? (
          <div className="mx-auto mt-14 max-w-md rounded-3xl border border-white/10 bg-[#1f2322] p-8 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#67c4b1]/15 text-[#67c4b1]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-5 text-2xl font-bold">Owner Sign In</h1>
            <p className="mt-2 text-sm text-[#9ba39e]">
              Sign in with your authorized Firebase admin account to review submitted feedback and wishlist registrations.
            </p>

            <form onSubmit={handleSignIn} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="text-xs font-medium text-[#9ba39e]">
                  Admin email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#161b1a] px-3.5 text-sm text-[#e4e6e1] focus:border-[#67c4b1]/60 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="text-xs font-medium text-[#9ba39e]">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#161b1a] px-3.5 text-sm text-[#e4e6e1] focus:border-[#67c4b1]/60 focus:outline-none"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-[#f87171]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#67c4b1] text-sm font-semibold text-[#111716] hover:bg-[#7ad2c0] disabled:opacity-65 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
                    activeTab === 'feedback'
                      ? 'bg-[#67c4b1] text-[#111716]'
                      : 'border border-white/10 bg-[#1f2322] text-[#9ba39e]'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Feedback ({feedback.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('wishlist')}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
                    activeTab === 'wishlist'
                      ? 'bg-[#67c4b1] text-[#111716]'
                      : 'border border-white/10 bg-[#1f2322] text-[#9ba39e]'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Wishlist ({wishlist.length})
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-[#707974]">
                  Signed in as <span className="text-[#e4e6e1]">{user.email}</span>
                </span>
                <button
                  type="button"
                  onClick={loadDashboard}
                  disabled={loadingData}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#1f2322] px-3.5 py-1.5 text-xs text-[#e4e6e1] hover:border-[#67c4b1]/45 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {dataError && (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-xs text-red-200"
              >
                {dataError}
              </div>
            )}

            {activeTab === 'feedback' ? (
              <div className="mt-6">
                <div className="mb-5 flex flex-wrap gap-2">
                  {['All', ...FEEDBACK_CATEGORIES].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-full px-3 py-1 text-xs cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-white/15 text-[#e4e6e1]'
                          : 'border border-white/10 text-[#9ba39e] hover:text-[#e4e6e1]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {filteredFeedback.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#1f2322] p-10 text-center text-sm text-[#9ba39e]">
                    No feedback submissions found in this view.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredFeedback.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-white/10 bg-[#1f2322] p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#67c4b1]/15 px-3 py-1 text-xs font-medium text-[#67c4b1]">
                              {item.category}
                            </span>
                            {item.createdAt && (
                              <span className="font-mono-label text-[11px] text-[#707974]">
                                {new Date(item.createdAt).toLocaleString()}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {(['new', 'reviewed', 'planned'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleStatusChange(item.id, st)}
                                className={`rounded-full px-2.5 py-1 text-[11px] capitalize cursor-pointer ${
                                  item.status === st
                                    ? 'bg-[#67c4b1] font-semibold text-[#111716]'
                                    : 'border border-white/10 text-[#9ba39e] hover:text-[#e4e6e1]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#e4e6e1]">
                          {item.message}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#9ba39e]">
                          {item.optionalEmail ? (
                            <span className="inline-flex items-center gap-1.5 text-[#67c4b1]">
                              <Mail className="h-3.5 w-3.5" />
                              Reply requested: {item.optionalEmail}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[#707974]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Anonymous submission
                            </span>
                          )}

                          {item.screenshotUrl && (
                            <a
                              href={item.screenshotUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#e4e6e1] underline-offset-4 hover:underline"
                            >
                              View attached screenshot
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#1f2322]">
                {wishlist.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#9ba39e]">
                    No wishlist registrations yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/10 bg-[#161b1a]/60 text-xs uppercase text-[#707974]">
                        <tr>
                          <th className="px-5 py-3">Email</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3">Source</th>
                          <th className="px-5 py-3">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/8">
                        {wishlist.map((entry) => (
                          <tr key={entry.id}>
                            <td className="px-5 py-3.5 font-medium text-[#e4e6e1]">
                              {entry.email}
                            </td>
                            <td className="px-5 py-3.5 text-[#67c4b1]">{entry.status}</td>
                            <td className="px-5 py-3.5 text-[#9ba39e]">{entry.source}</td>
                            <td className="px-5 py-3.5 font-mono-label text-xs text-[#707974]">
                              {entry.createdAt
                                ? new Date(entry.createdAt).toLocaleString()
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
