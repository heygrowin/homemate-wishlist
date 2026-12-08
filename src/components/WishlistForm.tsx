import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Loader2, PartyPopper, Sparkles } from 'lucide-react';
import { submitWishlistEmail } from '../services/homemateApi';

interface WishlistFormProps {
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'created'; message: string }
  | { kind: 'duplicate'; message: string }
  | { kind: 'error'; message: string };

interface ConfettiPiece {
  id: number;
  color: string;
  angleDeg: number;
  distance: number;
  rotEnd: number;
  isRibbon: boolean;
  size: number;
}

const CONFETTI_COLORS = [
  '#67c4b1',
  '#f5c542',
  '#34d399',
  '#38bdf8',
  '#a78bfa',
  '#f472b6',
];

const CONFETTI_PIECES: ConfettiPiece[] = Array.from({ length: 28 }, (_, idx) => {
  // Spread across an upward celebratory fan (-165deg to -15deg) plus subtle side bursts
  const baseAngle = -168 + (idx / 27) * 156;
  const jitter = ((idx * 37) % 19) - 9;
  return {
    id: idx,
    color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
    angleDeg: baseAngle + jitter,
    distance: 95 + ((idx * 43) % 115),
    rotEnd: ((idx % 2 === 0 ? 1 : -1) * (180 + ((idx * 53) % 240))),
    isRibbon: idx % 3 !== 0,
    size: idx % 4 === 0 ? 9 : 7,
  };
});

export const WishlistForm: React.FC<WishlistFormProps> = ({ inputRef }) => {
  const localInputRef = useRef<HTMLInputElement>(null);
  const resolvedInputRef = inputRef ?? localInputRef;

  const popupRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLDivElement>(null);
  const confettiRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  useEffect(() => {
    if (state.kind !== 'created' && state.kind !== 'duplicate') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (popupRef.current) {
        gsap.fromTo(
          popupRef.current,
          { scale: 0.82, y: 18, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.75)' }
        );
      }

      if (iconRef.current) {
        gsap.fromTo(
          iconRef.current,
          { scale: 0.5, rotation: -22 },
          {
            scale: 1,
            rotation: 0,
            duration: 0.65,
            delay: 0.08,
            ease: 'elastic.out(1, 0.55)',
          }
        );
      }

      confettiRefs.current.forEach((el, idx) => {
        const piece = CONFETTI_PIECES[idx];
        if (!el || !piece) return;

        const rad = (piece.angleDeg * Math.PI) / 180;
        const targetX = Math.cos(rad) * piece.distance;
        const targetY = Math.sin(rad) * piece.distance;

        gsap.set(el, {
          x: 0,
          y: 0,
          scale: 0.3,
          rotation: 0,
          opacity: 1,
        });

        const tl = gsap.timeline();
        tl.to(el, {
          x: targetX,
          y: targetY,
          scale: 1,
          rotation: piece.rotEnd * 0.65,
          duration: 0.55,
          ease: 'power3.out',
        }).to(
          el,
          {
            y: targetY + 48,
            rotation: piece.rotEnd,
            opacity: 0,
            scale: 0.75,
            duration: 0.65,
            ease: 'power2.in',
          },
          '-=0.12'
        );
      });
    }, popupRef);

    return () => ctx.revert();
  }, [state.kind]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state.kind === 'submitting') return;

    setState({ kind: 'submitting' });
    try {
      const result = await submitWishlistEmail(email, honeypot);
      if (result.status === 'duplicate') {
        setState({
          kind: 'duplicate',
          message: result.message,
        });
      } else {
        setState({
          kind: 'created',
          message: result.message,
        });
        setEmail('');
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setState({ kind: 'error', message });
    }
  };

  if (state.kind === 'created' || state.kind === 'duplicate') {
    const isDuplicate = state.kind === 'duplicate';

    return (
      <div className="relative mx-auto w-full max-w-md">
        {/* Party popper confetti burst layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={piece.id}
              ref={(el) => {
                confettiRefs.current[idx] = el;
              }}
              className="absolute block will-change-transform"
              style={{
                width: piece.isRibbon ? `${piece.size + 3}px` : `${piece.size}px`,
                height: piece.isRibbon ? `${Math.max(4, piece.size - 3)}px` : `${piece.size}px`,
                borderRadius: piece.isRibbon ? '2px' : '9999px',
                backgroundColor: piece.color,
                opacity: 0,
              }}
            />
          ))}
        </div>

        <div
          ref={popupRef}
          role="status"
          aria-live="polite"
          className="relative z-20 rounded-2xl border border-[#67c4b1]/40 bg-[#1f2322]/95 p-5 sm:p-6 text-left shadow-[0_22px_55px_-12px_rgba(0,0,0,0.8),0_0_32px_-10px_rgba(103,196,177,0.35)] backdrop-blur-md will-change-transform"
        >
          <div className="flex items-start gap-4">
            <div
              ref={iconRef}
              className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#67c4b1]/30 bg-[#67c4b1]/15 text-[#67c4b1]"
            >
              {isDuplicate ? (
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PartyPopper className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-bold text-[#e4e6e1]">
                {isDuplicate ? "You're already wishlisted!" : "You're wishlisted!"}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#9ba39e]">
                {isDuplicate
                  ? 'Good news — your spot is already saved on the list! Thanks for being part of the HomeMate journey.'
                  : "You're on the list — thanks for being part of the HomeMate journey."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setState({ kind: 'idle' });
                  if (isDuplicate) setEmail('');
                  setTimeout(() => resolvedInputRef.current?.focus(), 20);
                }}
                className="mt-3 text-xs font-medium text-[#67c4b1] underline-offset-4 hover:underline cursor-pointer"
              >
                {isDuplicate ? 'Try a different email' : 'Register another email'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative flex flex-col gap-2.5 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-[rgba(228,230,225,0.14)] sm:bg-[#1f2322]/95 sm:p-1.5 sm:shadow-[0_14px_40px_-10px_rgba(0,0,0,0.65)] sm:backdrop-blur-md sm:focus-within:border-[#67c4b1]/55"
      >
        {/* Honeypot anti-spam trap */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="wishlist-website-hp">Leave this field empty</label>
          <input
            id="wishlist-website-hp"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <label htmlFor="wishlist-email" className="sr-only">
          Email address
        </label>
        <input
          ref={resolvedInputRef}
          id="wishlist-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state.kind === 'error') setState({ kind: 'idle' });
          }}
          placeholder="Enter your email address"
          aria-describedby={state.kind === 'error' ? 'wishlist-error' : undefined}
          className="h-12 w-full rounded-full border border-[rgba(228,230,225,0.14)] bg-[#1f2322] px-5 text-sm text-[#e4e6e1] placeholder-[#707974] transition-colors focus:border-[#67c4b1]/60 focus:outline-none sm:h-11 sm:border-0 sm:bg-transparent sm:px-4"
        />

        <button
          type="submit"
          disabled={state.kind === 'submitting'}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#67c4b1] px-6 text-sm font-semibold text-[#111716] shadow-sm transition-all hover:bg-[#7ad2c0] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-65 sm:h-11 cursor-pointer"
        >
          {state.kind === 'submitting' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Joining…</span>
            </>
          ) : (
            <>
              <span>Join the Wishlist</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {state.kind === 'error' && (
        <p
          id="wishlist-error"
          role="alert"
          className="mt-2.5 text-xs font-medium text-[#f87171]"
        >
          {state.message}
        </p>
      )}
    </div>
  );
};
