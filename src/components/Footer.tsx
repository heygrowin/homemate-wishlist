import React from 'react';
import { HomeMateLogo } from './HomeMateLogo';

interface FooterProps {
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin }) => {
  const currentYear = new Date().getFullYear();

  const scrollTo = (e: React.MouseEvent<HTMLAnchorElement>, selector: string) => {
    e.preventDefault();
    document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="border-t border-[rgba(228,230,225,0.08)] bg-[#131716] px-5 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand & development status */}
          <div className="md:col-span-5">
            <HomeMateLogo size="md" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9ba39e]">
              A calmer way to bring personal finances, household essentials, shopping lists, and natural AI assistance together.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#67c4b1]/25 bg-[#1f2322] px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#67c4b1]" aria-hidden="true" />
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#67c4b1]">
                Currently in Development
              </span>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h3 className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#707974]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="#home"
                  onClick={(e) => scrollTo(e, '#home')}
                  className="text-[#9ba39e] transition-colors hover:text-[#e4e6e1]"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#the-app"
                  onClick={(e) => scrollTo(e, '#the-app')}
                  className="text-[#9ba39e] transition-colors hover:text-[#e4e6e1]"
                >
                  The App
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => scrollTo(e, '#about')}
                  className="text-[#9ba39e] transition-colors hover:text-[#e4e6e1]"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="#feedback"
                  onClick={(e) => scrollTo(e, '#feedback')}
                  className="text-[#9ba39e] transition-colors hover:text-[#e4e6e1]"
                >
                  Feedback
                </a>
              </li>
            </ul>
          </div>

          {/* Privacy Notice */}
          <div className="md:col-span-4" id="privacy">
            <h3 className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#707974]">
              Privacy Notice
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-[#9ba39e]">
              The <strong className="font-medium text-[#e4e6e1]">wishlist form</strong> collects only your email address so we can share HomeMate early-access updates. The <strong className="font-medium text-[#e4e6e1]">feedback form</strong> collects your message and an optional reply email stored separately from anonymous feedback. Submissions are never listed publicly.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#707974]">
              Privacy requests or data removal: contact{' '}
              <span className="text-[#9ba39e]">Ansh Rajput</span> at{' '}
              <a
                href="mailto:hey.growteam@gmail.com"
                className="text-[#9ba39e] underline underline-offset-4 transition-colors hover:text-[#e4e6e1]"
              >
                hey.growteam@gmail.com
              </a>
              .
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[rgba(228,230,225,0.08)] pt-8 text-xs text-[#707974] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {currentYear} HomeMate. All rights reserved.</p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-left text-xs text-[#707974] transition-colors hover:text-[#9ba39e] cursor-pointer"
          >
            Owner Portal
          </button>
        </div>
      </div>
    </footer>
  );
};
