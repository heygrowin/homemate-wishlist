import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HOMEMATE_SCREENS } from '../data/screens';

gsap.registerPlugin(ScrollTrigger);

const HEADLINE_TEXT = "We're building something better.";

export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const paragraphRef = useRef<HTMLParagraphElement>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [typedLength, setTypedLength] = useState<number>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? HEADLINE_TEXT.length
      : 0
  );
  const [typingDone, setTypingDone] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setTypedLength(HEADLINE_TEXT.length);
        setTypingDone(true);
      }
    };
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (reducedMotion) {
      setTypedLength(HEADLINE_TEXT.length);
      setTypingDone(true);
      return;
    }

    let intervalId: number | null = null;
    let started = false;

    const ctx = gsap.context(() => {
      gsap.set(badgeRef.current, { opacity: 0, y: 16 });
      gsap.set(dividerRef.current, { opacity: 0, scaleX: 0, transformOrigin: 'left center' });
      gsap.set(paragraphRef.current, { opacity: 0, y: 26 });

      // Status pill fades in + typing starts when section enters viewport
      ScrollTrigger.create({
        trigger: section,
        start: 'top 76%',
        once: true,
        onEnter: () => {
          gsap.to(badgeRef.current, {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
          });

          if (started) return;
          started = true;

          let count = 0;
          intervalId = window.setInterval(() => {
            count += 1;
            setTypedLength(count);
            if (count >= HEADLINE_TEXT.length) {
              if (intervalId !== null) window.clearInterval(intervalId);
              setTypingDone(true);
              gsap.to(dividerRef.current, {
                opacity: 0.8,
                scaleX: 1,
                duration: 0.55,
                ease: 'power2.out',
              });
            }
          }, 36);
        },
      });

      // Paragraph smoothly fades in slightly lower as user continues scrolling down
      gsap.to(paragraphRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: paragraphRef.current,
          start: 'top 66%',
          once: true,
        },
      });
    }, sectionRef);

    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      ctx.revert();
    };
  }, [reducedMotion]);

  const visibleHeadline = HEADLINE_TEXT.slice(0, typedLength);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative scroll-mt-16 border-t border-[rgba(228,230,225,0.08)] bg-[#161b1a] py-32 sm:py-44 px-5 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-4xl">
        <div
          ref={badgeRef}
          className="inline-flex items-center gap-2.5 rounded-full border border-[#67c4b1]/30 bg-[#1f2322] px-4 py-1.5"
        >
          <span className="h-2 w-2 rounded-full bg-[#67c4b1]" aria-hidden="true" />
          <span className="font-mono-label text-xs font-medium tracking-[0.16em] uppercase text-[#67c4b1]">
            CURRENTLY IN DEVELOPMENT
          </span>
        </div>

        {/* Preserve exact final height via sr-only/ghost layout so typing never shifts page flow */}
        <h2
          aria-label={HEADLINE_TEXT}
          className="relative font-display mt-8 text-4xl font-extrabold leading-[1.06] tracking-tight text-[#e4e6e1] sm:text-6xl lg:text-[64px]"
        >
          <span className="invisible select-none" aria-hidden="true">
            {HEADLINE_TEXT}
          </span>
          <span className="absolute inset-0">
            {visibleHeadline}
            {!reducedMotion && (
              <span
                aria-hidden="true"
                className={`ml-1 inline-block h-[0.88em] w-[3px] align-[-0.08em] bg-[#67c4b1] ${
                  typingDone ? 'opacity-0 transition-opacity duration-700' : 'animate-pulse'
                }`}
              />
            )}
          </span>
        </h2>

        <div
          ref={dividerRef}
          className="mt-14 sm:mt-16 flex h-[2px] w-40 overflow-hidden rounded-full opacity-75"
          aria-hidden="true"
        >
          {HOMEMATE_SCREENS.map((s) => (
            <span key={s.id} className="flex-1" style={{ backgroundColor: s.colorHex }} />
          ))}
        </div>

        <p
          ref={paragraphRef}
          className="mt-12 sm:mt-16 max-w-2xl text-lg leading-relaxed text-[#9ba39e] sm:text-xl sm:leading-relaxed"
        >
          HomeMate brings personal finance and everyday household management into one place — combining{' '}
          <span className="text-[#e4e6e1]">expense and income tracking</span>,{' '}
          <span className="text-[#e4e6e1]">budgets and spending insights</span>,{' '}
          <span className="text-[#e4e6e1]">household inventory</span>,{' '}
          <span className="text-[#e4e6e1]">shopping lists</span>,{' '}
          <span className="text-[#e4e6e1]">reminders and upcoming payments</span>, and{' '}
          <span className="text-[#e4e6e1]">AI-powered interaction</span>{' '}
          designed to make daily life easier to manage.
        </p>
      </div>
    </section>
  );
};
