import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown } from 'lucide-react';
import { HOMEMATE_SCREENS } from '../data/screens';
import { ScreenFrame } from './ScreenFrame';
import { WishlistForm } from './WishlistForm';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  wishlistInputRef: React.RefObject<HTMLInputElement | null>;
}

const DESKTOP_FLOATING_LAYOUT = [
  {
    screen: HOMEMATE_SCREENS[0], // Chat
    wrapperClass: 'left-[2%] xl:left-[4.5%] top-[13%] w-[124px] xl:w-[170px]',
    rotate: -6,
    floatY: -10,
    duration: 4.4,
    delay: 0,
    parallaxY: -55,
    opacity: 0.96,
  },
  {
    screen: HOMEMATE_SCREENS[1], // Activity
    wrapperClass: 'right-[2%] xl:right-[4.5%] top-[14%] w-[124px] xl:w-[170px]',
    rotate: 5.5,
    floatY: -12,
    duration: 4.8,
    delay: 0.4,
    parallaxY: -65,
    opacity: 0.96,
  },
  {
    screen: HOMEMATE_SCREENS[2], // At Home
    wrapperClass: 'left-[9.5%] xl:left-[13.5%] bottom-[6.5%] w-[112px] xl:w-[152px]',
    rotate: 4.5,
    floatY: 9,
    duration: 5.2,
    delay: 0.8,
    parallaxY: -35,
    opacity: 0.9,
  },
  {
    screen: HOMEMATE_SCREENS[3], // Lists
    wrapperClass: 'right-[6.5%] xl:right-[13.5%] bottom-[6.5%] w-[112px] xl:w-[152px]',
    rotate: -4.5,
    floatY: 11,
    duration: 4.9,
    delay: 0.2,
    parallaxY: -40,
    opacity: 0.9,
  },
  {
    screen: HOMEMATE_SCREENS[4], // More
    wrapperClass: 'left-[1.5%] xl:left-[2.5%] bottom-[4%] w-[98px] xl:w-[132px]',
    rotate: -7,
    floatY: 8,
    duration: 5.4,
    delay: 1.1,
    parallaxY: -25,
    opacity: 0.78,
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ wishlistInputRef }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const floatRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollWrapRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // Gentle ambient float on desktop screenshots
      floatRefs.current.forEach((el, idx) => {
        const cfg = DESKTOP_FLOATING_LAYOUT[idx];
        if (!el || !cfg) return;
        gsap.to(el, {
          y: cfg.floatY,
          duration: cfg.duration,
          delay: cfg.delay,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      // Subtle scroll-linked upward parallax as visitor scrolls out of Hero
      scrollWrapRefs.current.forEach((el, idx) => {
        const cfg = DESKTOP_FLOATING_LAYOUT[idx];
        if (!el || !cfg || !sectionRef.current) return;
        gsap.to(el, {
          y: cfg.parallaxY,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const scrollToJourney = () => {
    const target = document.getElementById('the-app');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[#161b1a] pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      {/* Atmospheric subtle background */}
      <div className="hero-ambient-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="subtle-dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        aria-hidden="true"
      />

      {/* Desktop floating screenshots layer (positioned safely outside central focal column) */}
      <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
        {DESKTOP_FLOATING_LAYOUT.map((item, idx) => (
          <div
            key={item.screen.id}
            ref={(el) => {
              scrollWrapRefs.current[idx] = el;
            }}
            className={`absolute ${item.wrapperClass}`}
            style={{ opacity: item.opacity }}
          >
            <div
              ref={(el) => {
                floatRefs.current[idx] = el;
              }}
              style={{ transform: `rotate(${item.rotate}deg)` }}
            >
              <ScreenFrame screen={item.screen} priority />
            </div>
          </div>
        ))}
      </div>

      {/* Central focal hero content with protective radial backdrop */}
      <div className="relative z-20 mx-auto flex w-full max-w-[540px] xl:max-w-[590px] flex-col items-center px-5 text-center">
        <div
          className="pointer-events-none absolute -inset-x-10 -inset-y-12 -z-10 rounded-full bg-[#161b1a]/80 blur-2xl"
          aria-hidden="true"
        />

        <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#e4e6e1] sm:text-5xl lg:text-[54px] xl:text-[58px]">
          Your money. Your home.{' '}
          <span className="text-[#67c4b1]">One smarter place.</span>
        </h1>

        <div className="mt-8 w-full">
          <WishlistForm inputRef={wishlistInputRef} />
        </div>

        {/* Mobile & Tablet preview fan so smaller viewports see all 5 screens cleanly without blocking the form */}
        <div className="mt-12 w-full lg:hidden" aria-label="HomeMate screen previews">
          <div className="mx-auto flex max-w-[340px] sm:max-w-[460px] md:max-w-[540px] items-end justify-center gap-1.5 sm:gap-2.5 px-2">
            {[
              { screen: HOMEMATE_SCREENS[4], cls: 'w-[54px] sm:w-[74px] md:w-[88px] -rotate-8 opacity-75 mb-1' },
              { screen: HOMEMATE_SCREENS[2], cls: 'w-[62px] sm:w-[86px] md:w-[100px] -rotate-4 opacity-90 mb-2' },
              { screen: HOMEMATE_SCREENS[0], cls: 'w-[78px] sm:w-[104px] md:w-[120px] z-10 shadow-2xl' },
              { screen: HOMEMATE_SCREENS[1], cls: 'w-[62px] sm:w-[86px] md:w-[100px] rotate-4 opacity-90 mb-2' },
              { screen: HOMEMATE_SCREENS[3], cls: 'w-[54px] sm:w-[74px] md:w-[88px] rotate-8 opacity-75 mb-1' },
            ].map(({ screen, cls }) => (
              <div key={screen.id} className={`shrink-0 transition-transform ${cls}`}>
                <ScreenFrame screen={screen} priority />
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={scrollToJourney}
          className="mt-10 hidden lg:inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-[#9ba39e] transition-colors hover:text-[#e4e6e1] cursor-pointer"
        >
          <span>Scroll to explore how it comes together</span>
          <ChevronDown className="h-3.5 w-3.5 animate-bounce" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
