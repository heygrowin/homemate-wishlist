import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { submitCommunityFeedback } from '../services/homemateApi';

gsap.registerPlugin(ScrollTrigger);

type FormStatus = 'idle' | 'submitting' | 'submitted' | 'error';

export const FeedbackSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  const [message, setMessage] = useState('');
  const [optionalEmail, setOptionalEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<FormStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.feedback-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.12,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'submitting') return;

    setStatus('submitting');
    setErrorMessage('');

    try {
      await submitCommunityFeedback({
        category: 'General feedback',
        message,
        optionalEmail,
        honeypot,
      });

      setStatus('submitted');
      setMessage('');
      setOptionalEmail('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to send feedback right now.';
      setErrorMessage(msg);
      setStatus('error');
    }
  };

  const resetForAnother = () => {
    setStatus('idle');
    setErrorMessage('');
  };

  return (
    <section
      id="feedback"
      ref={sectionRef}
      className="relative scroll-mt-16 border-t border-[rgba(228,230,225,0.08)] bg-[#161b1a] py-24 sm:py-32 px-5 sm:px-6 lg:px-8"
    >
      <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Left column: heading & concise copy */}
        <div className="feedback-reveal lg:col-span-5">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#e4e6e1] sm:text-4xl">
            Help shape HomeMate.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#9ba39e]">
            We&apos;re still building. Found something that needs fixing? Have an idea? Want to see a new feature? Tell us.
          </p>
        </div>

        {/* Right column: Anonymous Feedback form */}
        <div className="feedback-reveal lg:col-span-7">
          {status === 'submitted' ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-3xl border border-[#67c4b1]/30 bg-[#1f2322] p-8 sm:p-10 text-center shadow-xl"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#67c4b1]/15 text-[#67c4b1]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-bold text-[#e4e6e1]">
                Thank you for helping us improve HomeMate.
              </h3>
              <p className="mt-2.5 text-sm text-[#9ba39e]">
                Your note has been recorded privately for review as we continue building.
              </p>
              <button
                type="button"
                onClick={resetForAnother}
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#161b1a] px-5 py-2.5 text-xs font-semibold text-[#e4e6e1] transition-colors hover:border-[#67c4b1]/45 cursor-pointer"
              >
                Send another note
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-3xl border border-[rgba(228,230,225,0.1)] bg-[#1f2322]/90 p-6 sm:p-8 shadow-xl"
            >
              {/* Hidden honeypot */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="feedback-company-hp">Leave empty</label>
                <input
                  id="feedback-company-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* Feedback message (required) */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="feedback-message" className="text-sm font-medium text-[#e4e6e1]">
                    Your feedback <span className="text-[#67c4b1]">*</span>
                  </label>
                  <span className="font-mono-label text-[11px] text-[#707974]">
                    {message.length} / 3000
                  </span>
                </div>
                <textarea
                  id="feedback-message"
                  name="message"
                  rows={5}
                  required
                  maxLength={3000}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (status === 'error') {
                      setStatus('idle');
                      setErrorMessage('');
                    }
                  }}
                  placeholder="Share an idea, workflow suggestion, UI note, or bug you noticed..."
                  className="mt-2 w-full rounded-2xl border border-[rgba(228,230,225,0.12)] bg-[#161b1a] px-4 py-3 text-sm text-[#e4e6e1] placeholder-[#707974] transition-colors focus:border-[#67c4b1]/60 focus:outline-none"
                />
              </div>

              {/* Optional reply email */}
              <div className="mt-6">
                <label htmlFor="feedback-email" className="text-sm font-medium text-[#e4e6e1]">
                  Email for reply{' '}
                  <span className="text-xs font-normal text-[#707974]">(optional — leave blank to stay completely anonymous)</span>
                </label>
                <input
                  id="feedback-email"
                  name="optionalEmail"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={optionalEmail}
                  onChange={(e) => {
                    setOptionalEmail(e.target.value);
                    if (status === 'error') {
                      setStatus('idle');
                      setErrorMessage('');
                    }
                  }}
                  placeholder="you@example.com (optional)"
                  className="mt-2 h-11 w-full rounded-2xl border border-[rgba(228,230,225,0.12)] bg-[#161b1a] px-4 text-sm text-[#e4e6e1] placeholder-[#707974] transition-colors focus:border-[#67c4b1]/60 focus:outline-none"
                />
              </div>

              {status === 'error' && errorMessage && (
                <p role="alert" className="mt-4 text-xs font-medium text-[#f87171]">
                  {errorMessage}
                </p>
              )}

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-[#707974]">
                  No account needed. Protected against automated spam.
                </p>

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#67c4b1] px-6 text-sm font-semibold text-[#111716] shadow-sm transition-all hover:bg-[#7ad2c0] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
                >
                  {status === 'submitting' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Sending…</span>
                    </>
                  ) : (
                    <>
                      <span>Send Feedback</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
