import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FiveColorJourney } from './components/FiveColorJourney';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';

gsap.registerPlugin(ScrollTrigger);

const FeedbackSection = lazy(() =>
  import('./components/FeedbackSection').then((m) => ({ default: m.FeedbackSection }))
);
const AdminPortal = lazy(() =>
  import('./components/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#/admin' ||
    window.location.pathname === '/admin'
  );
}

export function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminLocation);
  const wishlistInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(isAdminLocation());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Ensure ScrollTrigger positions recalculate cleanly after initial fonts/assets & orientation changes
  useEffect(() => {
    if (isAdminRoute) return;

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    window.addEventListener('orientationchange', refresh);

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });

    const timer = window.setTimeout(refresh, 350);

    return () => {
      cancelled = true;
      window.removeEventListener('load', refresh);
      window.removeEventListener('orientationchange', refresh);
      window.clearTimeout(timer);
    };
  }, [isAdminRoute]);

  const handleJoinWishlistClick = () => {
    const hero = document.getElementById('home');
    hero?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      wishlistInputRef.current?.focus({ preventScroll: true });
    }, 450);
  };

  const openAdmin = () => {
    window.location.hash = '#/admin';
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToSite = () => {
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    window.location.hash = '';
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (isAdminRoute) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#161b1a] text-sm text-[#9ba39e]">
              Loading Owner Portal…
            </div>
          }
        >
          <AdminPortal onBackToSite={backToSite} />
        </Suspense>
        <Analytics />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#161b1a] text-[#e4e6e1]">
      <Navbar onJoinWishlistClick={handleJoinWishlistClick} />

      <main>
        <HeroSection wishlistInputRef={wishlistInputRef} />
        <FiveColorJourney />
        <AboutSection />

        <Suspense
          fallback={
            <section
              id="feedback"
              className="min-h-[540px] border-t border-[rgba(228,230,225,0.08)] bg-[#161b1a] py-24 px-5"
              aria-label="Loading feedback form"
            />
          }
        >
          <FeedbackSection />
        </Suspense>
      </main>

      <Footer onOpenAdmin={openAdmin} />
      <Analytics />
    </div>
  );
}

export default App;
