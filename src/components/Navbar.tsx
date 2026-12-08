import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { HomeMateLogo } from './HomeMateLogo';

interface NavbarProps {
  onJoinWishlistClick: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'The App', href: '#the-app' },
  { label: 'About', href: '#about' },
  { label: 'Feedback', href: '#feedback' },
];

export const Navbar: React.FC<NavbarProps> = ({ onJoinWishlistClick }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#161b1a]/88 backdrop-blur-md border-b border-[rgba(228,230,225,0.08)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
      >
        <a
          href="#home"
          onClick={(e) => handleNavClick(e, '#home')}
          className="inline-flex items-center rounded-lg focus-visible:outline-none"
          aria-label="HomeMate home"
        >
          <HomeMateLogo size="md" />
        </a>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="text-sm font-medium text-[#9ba39e] transition-colors hover:text-[#e4e6e1]"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={onJoinWishlistClick}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#67c4b1] px-4 py-2 text-xs sm:text-sm font-semibold text-[#111716] shadow-sm transition-all hover:bg-[#7bd0be] active:scale-[0.98] cursor-pointer"
          >
            Join Wishlist
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onJoinWishlistClick();
            }}
            className="inline-flex items-center rounded-full bg-[#67c4b1] px-3.5 py-1.5 text-xs font-semibold text-[#111716] cursor-pointer"
          >
            Wishlist
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#1f2322] text-[#e4e6e1] cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-white/8 bg-[#161b1a]/96 px-4 pb-5 pt-3 backdrop-blur-lg"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#e4e6e1] transition-colors hover:bg-[#1f2322]"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
