import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { getFirebaseServicesAsync } from '../lib/firebase';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import {
  AdminFeedbackRecord,
  AdminWishlistRecord,
  fetchAdminDashboardData,
  updateFeedbackStatus,
  updateWishlistStatus,
} from '../services/homemateApi';
import { HomeMateLogo } from './HomeMateLogo';

interface AdminPortalProps {
  onBackToSite: () => void;
}

type FeedbackStatusFilter = 'all' | 'new' | 'reviewed' | 'planned';
type WishlistStatusFilter = 'all' | 'pending' | 'invited';

function csvEscape(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onBackToSite }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [permissionDeniedUid, setPermissionDeniedUid] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<AdminWishlistRecord[]>([]);
  const [feedback, setFeedback] = useState<AdminFeedbackRecord[]>([]);

  const [activeTab, setActiveTab] = useState<'feedback' | 'wishlist'>('feedback');
  const [feedbackStatusFilter, setFeedbackStatusFilter] =
    useState<FeedbackStatusFilter>('all');
  const [wishlistStatusFilter, setWishlistStatusFilter] =
    useState<WishlistStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const loadDashboard = async (signedInUser?: User | null) => {
    const activeUser = signedInUser ?? user;
    setLoadingData(true);
    setDataError('');
    setPermissionDeniedUid(null);
    try {
      const result = await fetchAdminDashboardData();
      setWishlist(result.wishlist);
      setFeedback(result.feedback);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';
      if (
        (code === 'permission-denied' || msg.toLowerCase().includes('permission')) &&
        activeUser
      ) {
        setPermissionDeniedUid(activeUser.uid);
        setDataError(
          'This account does not yet have admin access in Firestore Rules.'
        );
      } else {
        setDataError(
          msg || 'Unable to load records right now. Please try again.'
        );
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboard(user);
    } else {
      setWishlist([]);
      setFeedback([]);
      setPermissionDeniedUid(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const services = await getFirebaseServicesAsync();
    if (!services) {
      setAuthError('Authentication service is currently unavailable.');
      return;
    }

    setSigningIn(true);
    setAuthError('');
    setResetNotice('');
    try {
      const { signInWithEmailAndPassword } = await import('firebase/auth');
      await signInWithEmailAndPassword(services.auth, email.trim(), password);
      setPassword('');
    } catch {
      setAuthError('Invalid email or password.');
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordReset = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setAuthError('Enter your admin email address first to receive a password reset link.');
      return;
    }
    const services = await getFirebaseServicesAsync();
    if (!services) {
      setAuthError('Authentication service is currently unavailable.');
      return;
    }

    setSendingReset(true);
    setAuthError('');
    setResetNotice('');
    try {
      const { sendPasswordResetEmail } = await import('firebase/auth');
      await sendPasswordResetEmail(services.auth, trimmed);
      setResetNotice(`Password reset email sent to ${trimmed}. Check your inbox.`);
    } catch {
      setAuthError('Could not send password reset email. Verify your email address.');
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignOut = async () => {
    const services = await getFirebaseServicesAsync();
    if (services) {
      const { signOut } = await import('firebase/auth');
      await signOut(services.auth);
    }
  };

  const handleFeedbackStatusChange = async (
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

  const handleWishlistStatusChange = async (
    wishlistId: string,
    nextStatus: 'pending' | 'invited'
  ) => {
    try {
      await updateWishlistStatus(wishlistId, nextStatus);
      setWishlist((prev) =>
        prev.map((item) => (item.id === wishlistId ? { ...item, status: nextStatus } : item))
      );
    } catch {
      setDataError('Could not update wishlist status.');
    }
  };

  const handleExportWishlistCsv = () => {
    const header = ['Email', 'Normalized Email', 'Status', 'Source', 'Joined At'];
    const rows = wishlist.map((w) => [
      csvEscape(w.email),
      csvEscape(w.normalizedEmail),
      csvEscape(w.status),
      csvEscape(w.source),
      csvEscape(w.createdAt || ''),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `homemate-wishlist-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentSignups = wishlist.filter(
      (w) => w.createdAt && new Date(w.createdAt).getTime() >= weekAgo
    ).length;
    const recentFeedback = feedback.filter(
      (f) => f.createdAt && new Date(f.createdAt).getTime() >= weekAgo
    ).length;

    return {
      wishlistTotal: wishlist.length,
      wishlistPending: wishlist.filter((w) => w.status === 'pending').length,
      wishlistInvited: wishlist.filter((w) => w.status === 'invited').length,
      feedbackTotal: feedback.length,
      feedbackNew: feedback.filter((f) => f.status === 'new').length,
      feedbackReviewed: feedback.filter((f) => f.status === 'reviewed').length,
      feedbackPlanned: feedback.filter((f) => f.status === 'planned').length,
      replyRequests: feedback.filter((f) => Boolean(f.optionalEmail)).length,
      recentTotal: recentSignups + recentFeedback,
    };
  }, [wishlist, feedback]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredFeedback = useMemo(() => {
    return feedback.filter((item) => {
      if (feedbackStatusFilter !== 'all' && item.status !== feedbackStatusFilter) {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        item.message.toLowerCase().includes(normalizedSearch) ||
        (item.optionalEmail && item.optionalEmail.toLowerCase().includes(normalizedSearch))
      );
    });
  }, [feedback, feedbackStatusFilter, normalizedSearch]);

  const filteredWishlist = useMemo(() => {
    return wishlist.filter((item) => {
      if (wishlistStatusFilter !== 'all' && item.status !== wishlistStatusFilter) {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        item.email.toLowerCase().includes(normalizedSearch) ||
        item.normalizedEmail.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [wishlist, wishlistStatusFilter, normalizedSearch]);

  return (
    <div className="min-h-screen bg-[#161b1a] px-4 py-8 text-[#e4e6e1] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3.5">
            <HomeMateLogo size="sm" />
            <span className="font-mono-label rounded-full border border-white/10 bg-[#1f2322] px-3 py-1 text-[11px] uppercase tracking-wider text-[#67c4b1]">
              Owner Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-2.5">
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
              Sign in with your Firebase Authentication account to view stats, feedback statuses, and wishlist emails. Passwords are verified directly through Firebase Auth.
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
                  placeholder="owner@example.com"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/12 bg-[#161b1a] px-3.5 text-sm text-[#e4e6e1] placeholder-[#707974] focus:border-[#67c4b1]/60 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="admin-password" className="text-xs font-medium text-[#9ba39e]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={sendingReset}
                    className="text-[11px] font-medium text-[#67c4b1] hover:underline disabled:opacity-60 cursor-pointer"
                  >
                    {sendingReset ? 'Sending…' : 'Forgot / Reset password'}
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#161b1a] pl-3.5 pr-10 text-sm text-[#e4e6e1] focus:border-[#67c4b1]/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#707974] hover:text-[#e4e6e1] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-[#f87171]">
                  {authError}
                </p>
              )}

              {resetNotice && (
                <p role="status" className="text-xs font-medium text-[#67c4b1]">
                  {resetNotice}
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
          <div className="mt-8 space-y-6">
            {/* Summary Stats Overview */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#1f2322] p-5">
                <div className="flex items-center justify-between text-xs text-[#9ba39e]">
                  <span>Wishlist Signups</span>
                  <Users className="h-4 w-4 text-[#67c4b1]" aria-hidden="true" />
                </div>
                <p className="font-display mt-2 text-3xl font-bold text-[#e4e6e1]">
                  {stats.wishlistTotal}
                </p>
                <p className="mt-1.5 font-mono-label text-[11px] text-[#707974]">
                  {stats.wishlistPending} pending · {stats.wishlistInvited} invited
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#1f2322] p-5">
                <div className="flex items-center justify-between text-xs text-[#9ba39e]">
                  <span>Feedback Notes</span>
                  <MessageSquare className="h-4 w-4 text-[#f5c542]" aria-hidden="true" />
                </div>
                <p className="font-display mt-2 text-3xl font-bold text-[#e4e6e1]">
                  {stats.feedbackTotal}
                </p>
                <p className="mt-1.5 font-mono-label text-[11px] text-[#707974]">
                  {stats.feedbackNew} new · {stats.feedbackReviewed} reviewed · {stats.feedbackPlanned} planned
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#1f2322] p-5">
                <div className="flex items-center justify-between text-xs text-[#9ba39e]">
                  <span>Reply Requests</span>
                  <Mail className="h-4 w-4 text-[#38bdf8]" aria-hidden="true" />
                </div>
                <p className="font-display mt-2 text-3xl font-bold text-[#e4e6e1]">
                  {stats.replyRequests}
                </p>
                <p className="mt-1.5 font-mono-label text-[11px] text-[#707974]">
                  Feedback with contact email
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#1f2322] p-5">
                <div className="flex items-center justify-between text-xs text-[#9ba39e]">
                  <span>Last 7 Days</span>
                  <CheckCircle2 className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                </div>
                <p className="font-display mt-2 text-3xl font-bold text-[#e4e6e1]">
                  {stats.recentTotal}
                </p>
                <p className="mt-1.5 font-mono-label text-[11px] text-[#707974]">
                  Combined recent activity
                </p>
              </div>
            </div>

            {dataError && (
              <div
                role="alert"
                className="rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-xs text-red-200"
              >
                <p className="font-semibold">{dataError}</p>
                {permissionDeniedUid && (
                  <p className="mt-2 text-red-100/90">
                    In Firebase Console → Firestore Database, create a document at{' '}
                    <code className="rounded bg-black/30 px-1.5 py-0.5">
                      admins/{permissionDeniedUid}
                    </code>{' '}
                    then click Refresh.
                  </p>
                )}
              </div>
            )}

            {/* Tabs + Search + Actions */}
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

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#707974]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeTab === 'feedback'
                        ? 'Search feedback or email…'
                        : 'Search wishlist emails…'
                    }
                    className="h-9 w-52 rounded-full border border-white/12 bg-[#1f2322] pl-8 pr-3 text-xs text-[#e4e6e1] placeholder-[#707974] focus:border-[#67c4b1]/60 focus:outline-none"
                  />
                </div>

                {activeTab === 'wishlist' && wishlist.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportWishlistCsv}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-[#1f2322] px-3.5 text-xs text-[#e4e6e1] hover:border-[#67c4b1]/45 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export CSV
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => loadDashboard()}
                  disabled={loadingData}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-[#1f2322] px-3.5 text-xs text-[#e4e6e1] hover:border-[#67c4b1]/45 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {activeTab === 'feedback' ? (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 'new', 'reviewed', 'planned'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFeedbackStatusFilter(st)}
                        className={`rounded-full px-3 py-1 text-xs capitalize cursor-pointer ${
                          feedbackStatusFilter === st
                            ? 'bg-white/15 font-medium text-[#e4e6e1]'
                            : 'border border-white/10 text-[#9ba39e] hover:text-[#e4e6e1]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-[#707974]">
                    Signed in as <span className="text-[#e4e6e1]">{user.email}</span>
                  </span>
                </div>

                {filteredFeedback.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#1f2322] p-10 text-center text-sm text-[#9ba39e]">
                    No feedback submissions match this filter.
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
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                                item.status === 'planned'
                                  ? 'bg-[#a78bfa]/18 text-[#c4b5fd]'
                                  : item.status === 'reviewed'
                                    ? 'bg-[#38bdf8]/18 text-[#7dd3fc]'
                                    : 'bg-[#67c4b1]/18 text-[#67c4b1]'
                              }`}
                            >
                              {item.status}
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
                                onClick={() => handleFeedbackStatusChange(item.id, st)}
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
                            <a
                              href={`mailto:${item.optionalEmail}`}
                              className="inline-flex items-center gap-1.5 text-[#67c4b1] hover:underline underline-offset-4"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Reply: {item.optionalEmail}
                            </a>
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
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 'pending', 'invited'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setWishlistStatusFilter(st)}
                        className={`rounded-full px-3 py-1 text-xs capitalize cursor-pointer ${
                          wishlistStatusFilter === st
                            ? 'bg-white/15 font-medium text-[#e4e6e1]'
                            : 'border border-white/10 text-[#9ba39e] hover:text-[#e4e6e1]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-[#707974]">
                    Signed in as <span className="text-[#e4e6e1]">{user.email}</span>
                  </span>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1f2322]">
                  {filteredWishlist.length === 0 ? (
                    <p className="p-10 text-center text-sm text-[#9ba39e]">
                      No wishlist registrations match this filter.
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
                          {filteredWishlist.map((entry) => (
                            <tr key={entry.id}>
                              <td className="px-5 py-3.5 font-medium text-[#e4e6e1]">
                                {entry.email}
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="inline-flex items-center gap-1.5">
                                  {(['pending', 'invited'] as const).map((st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => handleWishlistStatusChange(entry.id, st)}
                                      className={`rounded-full px-2.5 py-0.5 text-[11px] capitalize cursor-pointer ${
                                        entry.status === st
                                          ? 'bg-[#67c4b1] font-semibold text-[#111716]'
                                          : 'border border-white/10 text-[#9ba39e] hover:text-[#e4e6e1]'
                                      }`}
                                    >
                                      {st}
                                    </button>
                                  ))}
                                </div>
                              </td>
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
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
