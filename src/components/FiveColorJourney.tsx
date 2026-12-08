import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HOMEMATE_SCREENS } from '../data/screens';
import { ScreenFrame } from './ScreenFrame';

gsap.registerPlugin(ScrollTrigger);

interface PathSpec {
  desktopD: string;
  mobileD: string;
  pileRot: number;
  desktopPileScale: number;
  mobilePileScale: number;
  zIndex: number;
  parallaxX: number;
  parallaxY: number;
}

/**
 * Coordinates for the five colour-coded motion paths.
 * Desktop viewBox: 1440 x 900 (pile center ~ 720, 465).
 * Mobile viewBox:  400 x 800  (pile center ~ 200, 420), designed with wide sweeping curves
 * from outer left/right edges so the trails remain dramatic around the compact mobile pile.
 */
const PATH_SPECS: PathSpec[] = [
  {
    // 01 Yellow — Chat (lands front center)
    desktopD: 'M 140 165 C 210 460, 420 630, 720 468',
    mobileD: 'M 22 175 C 18 355, 92 480, 200 420',
    pileRot: -2.5,
    desktopPileScale: 0.78,
    mobilePileScale: 0.58,
    zIndex: 15,
    parallaxX: 0,
    parallaxY: 0,
  },
  {
    // 02 Green — Activity (lands overlapping slightly behind-right)
    desktopD: 'M 1300 175 C 1220 455, 1020 620, 764 450',
    mobileD: 'M 378 185 C 382 360, 315 475, 224 410',
    pileRot: 4.5,
    desktopPileScale: 0.76,
    mobilePileScale: 0.56,
    zIndex: 14,
    parallaxX: 16,
    parallaxY: -6,
  },
  {
    // 03 Blue — At Home (lands overlapping slightly behind-left)
    desktopD: 'M 125 650 C 315 735, 480 340, 666 476',
    mobileD: 'M 20 625 C 65 715, 95 340, 176 428',
    pileRot: -6.5,
    desktopPileScale: 0.75,
    mobilePileScale: 0.55,
    zIndex: 13,
    parallaxX: -18,
    parallaxY: 8,
  },
  {
    // 04 Purple — Lists (lands overlapping upper-left/behind)
    desktopD: 'M 1010 95 C 1140 275, 920 365, 692 436',
    mobileD: 'M 332 130 C 385 255, 285 310, 188 398',
    pileRot: -4.5,
    desktopPileScale: 0.74,
    mobilePileScale: 0.54,
    zIndex: 12,
    parallaxX: -10,
    parallaxY: -12,
  },
  {
    // 05 Pink — More (lands overlapping lower-right/behind)
    desktopD: 'M 1315 665 C 1100 745, 935 365, 782 482',
    mobileD: 'M 380 635 C 330 725, 300 355, 228 434',
    pileRot: 7.5,
    desktopPileScale: 0.73,
    mobilePileScale: 0.53,
    zIndex: 11,
    parallaxX: 20,
    parallaxY: 10,
  },
];

const SHORT_LABELS: readonly string[] = [
  'Chat — Your personal AI assistant.',
  'Activity — Understand your money.',
  'At Home — Know what you already have.',
  'Lists — Never forget what you need.',
  'More — Everything else in one place.',
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const FiveColorJourney: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const mainPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const glowPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const beadRefs = useRef<(SVGCircleElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const topJourneyHudRef = useRef<HTMLDivElement>(null);
  const topShowcaseHudRef = useRef<HTMLDivElement>(null);
  const bottomShowcaseLabelRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const [activePathIdx, setActivePathIdx] = useState(0);
  const [activeShowcaseIdx, setActiveShowcaseIdx] = useState(0);
  const [inShowcasePhase, setInShowcasePhase] = useState(false);

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(mqMotion.matches);
    const syncViewport = () => setIsMobile(window.innerWidth < 768);

    mqMotion.addEventListener('change', syncMotion);
    window.addEventListener('resize', syncViewport);
    return () => {
      mqMotion.removeEventListener('change', syncMotion);
      window.removeEventListener('resize', syncViewport);
    };
  }, []);

  const vbW = isMobile ? 400 : 1440;
  const vbH = isMobile ? 800 : 900;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (reducedMotion) {
      mainPathRefs.current.forEach((p) => {
        if (p) p.style.strokeDashoffset = '0';
      });
      glowPathRefs.current.forEach((p) => {
        if (p) p.style.strokeDashoffset = '0';
      });
      if (svgRef.current) svgRef.current.style.opacity = '0.9';
      return;
    }

    const ctx = gsap.context(() => {
      const computeMetrics = () => {
        const stageW = section.clientWidth || window.innerWidth;
        const stageH = section.clientHeight || window.innerHeight;
        const mobile = stageW < 768;

        const cardBaseW = mobile
          ? Math.min(208, Math.max(146, Math.round(Math.min(stageW * 0.49, stageH * 0.24))))
          : Math.min(234, Math.max(168, Math.round(Math.min(stageH * 0.255, stageW * 0.2))));

        const slotSpacing = mobile
          ? Math.round(stageW * 0.58)
          : Math.round(cardBaseW * 1.48);

        const showcaseCenterY = mobile ? stageH * 0.48 : stageH * 0.475;

        const pathData = PATH_SPECS.map((spec, idx) => {
          const p = mainPathRefs.current[idx];
          const len = p ? p.getTotalLength() : 0;
          const endPt = p && len > 0 ? p.getPointAtLength(len) : { x: vbW / 2, y: vbH / 2 };
          return {
            spec,
            len,
            endPxX: (endPt.x / vbW) * stageW,
            endPxY: (endPt.y / vbH) * stageH,
          };
        });

        cardRefs.current.forEach((card) => {
          if (card) card.style.width = `${cardBaseW}px`;
        });

        return {
          stageW,
          stageH,
          mobile,
          cardBaseW,
          slotSpacing,
          showcaseCenterY,
          pathData,
        };
      };

      let metrics = computeMetrics();

      const applyProgress = (progress: number) => {
        const {
          stageW,
          stageH,
          mobile,
          slotSpacing,
          showcaseCenterY,
          pathData,
        } = metrics;

        const zoomT = easeInOutCubic(clamp01((progress - 0.47) / 0.11));
        const spreadT = easeInOutCubic(clamp01((progress - 0.58) / 0.08));
        const trackProgress = clamp01((progress - 0.66) / 0.32) * (HOMEMATE_SCREENS.length - 1);

        const currentPathIdx = Math.min(4, Math.floor(clamp01(progress / 0.44) * 4.99));
        const nearestShowcaseIdx = Math.min(
          4,
          Math.max(0, Math.round(trackProgress))
        );
        const isInShowcase = progress >= 0.58;

        setActivePathIdx((prev) => (prev !== currentPathIdx ? currentPathIdx : prev));
        setActiveShowcaseIdx((prev) =>
          prev !== nearestShowcaseIdx ? nearestShowcaseIdx : prev
        );
        setInShowcasePhase((prev) => (prev !== isInShowcase ? isInShowcase : prev));

        const pathFadeOut = mobile ? 0 : 1 - clamp01((progress - 0.47) / 0.07);
        if (svgRef.current) {
          svgRef.current.style.opacity = `${pathFadeOut}`;
        }

        const journeyHudOpacity = 1 - clamp01((progress - 0.48) / 0.08);
        const showcaseHudOpacity = clamp01((progress - 0.57) / 0.07);

        if (topJourneyHudRef.current) {
          topJourneyHudRef.current.style.opacity = `${journeyHudOpacity}`;
        }
        if (topShowcaseHudRef.current) {
          topShowcaseHudRef.current.style.opacity = `${showcaseHudOpacity}`;
          topShowcaseHudRef.current.style.pointerEvents =
            showcaseHudOpacity > 0.5 ? 'auto' : 'none';
        }
        if (bottomShowcaseLabelRef.current) {
          bottomShowcaseLabelRef.current.style.opacity = `${showcaseHudOpacity}`;
        }
        if (auraRef.current) {
          auraRef.current.style.opacity = `${0.16 + zoomT * 0.44 - spreadT * 0.25}`;
        }

        for (let i = 0; i < pathData.length; i++) {
          const { spec, len, endPxX, endPxY } = pathData[i];
          const mainPath = mainPathRefs.current[i];
          const glowPath = glowPathRefs.current[i];
          const bead = beadRefs.current[i];
          const card = cardRefs.current[i];

          if (!mainPath || !card || len <= 0) continue;

          const segStart = i * 0.08;
          const segDur = 0.12;
          const rawT = clamp01((progress - segStart) / segDur);
          const pathT = easeOutCubic(rawT);

          const dashOffset = len * (1 - pathT);
          mainPath.style.strokeDasharray = `${len}`;
          mainPath.style.strokeDashoffset = `${dashOffset}`;
          if (glowPath) {
            glowPath.style.strokeDasharray = `${len}`;
            glowPath.style.strokeDashoffset = `${dashOffset}`;
          }

          const pt = mainPath.getPointAtLength(pathT * len);
          const pathPxX = (pt.x / vbW) * stageW;
          const pathPxY = (pt.y / vbH) * stageH;

          if (bead) {
            bead.setAttribute('cx', pt.x.toFixed(1));
            bead.setAttribute('cy', pt.y.toFixed(1));
            bead.style.opacity =
              !mobile && rawT > 0.01 && pathFadeOut > 0.05 ? `${pathFadeOut}` : '0';
          }

          const pileScale = mobile ? spec.mobilePileScale : spec.desktopPileScale;

          const entryFade = clamp01(rawT / 0.16);
          const travelScale = lerp(pileScale * 0.65, pileScale, pathT);
          const travelRot = lerp(spec.pileRot * 1.55, spec.pileRot, pathT);

          const pileZoomScale = lerp(pileScale, 1.0 - i * 0.025, zoomT);
          const zoomedX = endPxX + spec.parallaxX * (mobile ? 0.55 : 1.0) * zoomT;
          const zoomedY =
            lerp(endPxY, showcaseCenterY, zoomT * 0.45) +
            spec.parallaxY * (mobile ? 0.55 : 1.0) * zoomT;
          const zoomedRot = lerp(spec.pileRot, spec.pileRot * 0.65, zoomT);

          const preSpreadX = pathT < 1 ? pathPxX : zoomedX;
          const preSpreadY = pathT < 1 ? pathPxY : zoomedY;
          const preSpreadScale = pathT < 1 ? travelScale : pileZoomScale;
          const preSpreadRot = pathT < 1 ? travelRot : zoomedRot;

          const slotDist = i - trackProgress;
          const absDist = Math.abs(slotDist);
          const showcaseX = stageW / 2 + slotDist * slotSpacing;
          const showcaseY = showcaseCenterY;
          const showcaseScale = 1 - Math.min(1, absDist) * 0.17;
          const showcaseOpacity = clamp01(1 - Math.min(1.55, absDist) * 0.62);

          const finalX = lerp(preSpreadX, showcaseX, spreadT);
          const finalY = lerp(preSpreadY, showcaseY, spreadT);
          const finalScale = lerp(preSpreadScale, showcaseScale, spreadT);
          const finalRot = lerp(preSpreadRot, 0, spreadT);
          const finalOpacity = lerp(entryFade, showcaseOpacity, spreadT);

          card.style.opacity = `${finalOpacity}`;
          card.style.zIndex =
            spreadT > 0.45
              ? `${20 - Math.round(absDist)}`
              : `${spec.zIndex}`;
          card.style.transform = `translate3d(${finalX}px, ${finalY}px, 0) translate(-50%, -50%) rotate(${finalRot}deg) scale(${finalScale})`;

          const shell = card.firstElementChild as HTMLElement | null;
          if (shell) {
            const screen = HOMEMATE_SCREENS[i];
            if (mobile) {
              // Neon colored border ring around every mobile screen instead of SVG lines
              const isFocusedShowcase = spreadT > 0.35 && absDist < 0.48;
              const borderWidth = spreadT <= 0.35 || isFocusedShowcase ? '2px' : '1.5px';
              const glowAlpha = spreadT <= 0.35 || isFocusedShowcase ? 'aa' : '44';
              shell.style.boxShadow = `0 22px 48px -12px rgba(0,0,0,0.85), 0 0 0 ${borderWidth} ${screen.colorHex}, 0 0 24px -2px ${screen.colorHex}${glowAlpha}`;
            } else if (spreadT > 0.35 && absDist < 0.48) {
              shell.style.boxShadow = `0 26px 64px -14px rgba(0,0,0,0.82), 0 0 0 1px ${screen.colorHex}70, 0 0 32px -8px ${screen.colorGlow}`;
            } else {
              shell.style.boxShadow = '';
            }
          }
        }
      };

      applyProgress(0);

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => (window.innerWidth < 768 ? '+=4400' : '+=5600'),
        pin: true,
        scrub: 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          metrics = computeMetrics();
          applyProgress(self.progress);
        },
        onUpdate: (self) => {
          applyProgress(self.progress);
        },
      });

      stRef.current = st;
    }, sectionRef);

    return () => {
      stRef.current = null;
      ctx.revert();
    };
  }, [reducedMotion, vbW, vbH]);

  const jumpToShowcaseScreen = (idx: number) => {
    const clamped = Math.max(0, Math.min(HOMEMATE_SCREENS.length - 1, idx));
    if (reducedMotion || !stRef.current) {
      setActiveShowcaseIdx(clamped);
      return;
    }
    const st = stRef.current;
    const targetProgress = 0.66 + (clamped / (HOMEMATE_SCREENS.length - 1)) * 0.32;
    const targetY = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!inShowcasePhase || e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (
      !inShowcasePhase ||
      touchStartX.current === null ||
      touchStartY.current === null ||
      e.changedTouches.length !== 1
    ) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0 && activeShowcaseIdx < HOMEMATE_SCREENS.length - 1) {
        jumpToShowcaseScreen(activeShowcaseIdx + 1);
      } else if (dx > 0 && activeShowcaseIdx > 0) {
        jumpToShowcaseScreen(activeShowcaseIdx - 1);
      }
    }
  };

  const activeScreen = HOMEMATE_SCREENS[activeShowcaseIdx] ?? HOMEMATE_SCREENS[0];

  if (reducedMotion) {
    return (
      <section
        id="the-app"
        ref={sectionRef}
        aria-label="HomeMate five-screen journey and showcase"
        className="relative scroll-mt-16 bg-[#161b1a] py-20 px-5 sm:px-8"
      >
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-8 flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/10 bg-[#1f2322]/90 px-3 py-1.5">
              {HOMEMATE_SCREENS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveShowcaseIdx(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    idx === activeShowcaseIdx
                      ? 'bg-white/10 text-[#e4e6e1]'
                      : 'text-[#9ba39e] hover:text-[#e4e6e1]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: s.colorHex }}
                  />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold text-[#e4e6e1] sm:text-3xl">
            {SHORT_LABELS[activeShowcaseIdx]}
          </h2>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {HOMEMATE_SCREENS.map((screen, idx) => (
              <button
                key={screen.id}
                type="button"
                onClick={() => setActiveShowcaseIdx(idx)}
                className={`text-left transition-opacity cursor-pointer ${
                  idx === activeShowcaseIdx ? 'opacity-100' : 'opacity-65 hover:opacity-95'
                }`}
              >
                <ScreenFrame screen={screen} accentRing={idx === activeShowcaseIdx} priority />
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2">
            <span className="font-mono-label rounded-full border border-white/10 bg-[#1f2322] px-3 py-1 text-xs">
              <span style={{ color: activeScreen.colorHex }}>{activeScreen.indexLabel}</span>
              <span className="text-[#707974]"> / 05</span>
            </span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="the-app"
      ref={sectionRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="HomeMate continuous five-screen journey and showcase"
      className="relative h-[100svh] w-full overflow-hidden bg-[#161b1a]"
    >
      {/* Subtle central ambient aura */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: 0.16,
          background:
            'radial-gradient(48% 48% at 50% 50%, rgba(103, 196, 177, 0.16) 0%, rgba(103, 196, 177, 0.03) 55%, transparent 80%)',
        }}
      />

      {/* Top HUD — Centered Five-Screen Pill (visible on both Desktop and Mobile) */}
      <div
        ref={topJourneyHudRef}
        className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-3 pt-3 sm:px-8 sm:pt-4"
      >
        <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 sm:gap-1.5 rounded-full border border-white/10 bg-[#1f2322]/90 px-2.5 py-1.5 sm:px-3.5 backdrop-blur-sm">
          {HOMEMATE_SCREENS.map((s, idx) => {
            const reached = activePathIdx >= idx;
            const current = activePathIdx === idx;
            return (
              <span
                key={s.id}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
                  current
                    ? 'bg-white/10 text-[#e4e6e1]'
                    : reached
                      ? 'text-[#e4e6e1]/80'
                      : 'text-[#707974]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: s.colorHex,
                    opacity: reached ? 1 : 0.35,
                  }}
                />
                <span>{s.name}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Top HUD — Minimal Showcase Progress (Act 3 -> Act 4) */}
      <div
        ref={topShowcaseHudRef}
        style={{ opacity: 0, pointerEvents: 'none' }}
        className="absolute inset-x-0 top-16 z-30 mx-auto flex max-w-6xl items-center justify-between px-5 pt-3 sm:px-8 sm:pt-4"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="h-2 w-2 rounded-full transition-colors duration-300"
            style={{ backgroundColor: activeScreen.colorHex }}
          />
          <span className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#9ba39e]">
            {activeScreen.name}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" role="tablist" aria-label="App screens">
            {HOMEMATE_SCREENS.map((s, idx) => {
              const isActive = idx === activeShowcaseIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View ${s.name}`}
                  onClick={() => jumpToShowcaseScreen(idx)}
                  className="flex h-7 items-center px-1 cursor-pointer"
                >
                  <span
                    className="block h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: isActive ? '22px' : '7px',
                      backgroundColor: isActive ? s.colorHex : 'rgba(228,230,225,0.22)',
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="font-mono-label rounded-full border border-white/10 bg-[#1f2322]/90 px-3 py-1 text-xs font-medium text-[#e4e6e1]">
            <span style={{ color: activeScreen.colorHex }}>{activeScreen.indexLabel}</span>
            <span className="text-[#707974]"> / 05</span>
          </div>
        </div>
      </div>

      {/* SVG Five-Colour Motion Paths Layer (hidden visually on mobile; preserved for path motion math) */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${vbW} ${vbH}`}
        preserveAspectRatio="none"
        className={`pointer-events-none absolute inset-0 z-10 h-full w-full ${
          isMobile ? 'opacity-0 invisible' : ''
        }`}
        aria-hidden="true"
      >
        {PATH_SPECS.map((spec, idx) => {
          const screen = HOMEMATE_SCREENS[idx];
          const d = isMobile ? spec.mobileD : spec.desktopD;
          return (
            <g key={screen.id}>
              <path
                ref={(el) => {
                  glowPathRefs.current[idx] = el;
                }}
                d={d}
                fill="none"
                stroke={screen.colorHex}
                strokeWidth={isMobile ? 11 : 13}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                opacity={0.2}
              />
              <path
                ref={(el) => {
                  mainPathRefs.current[idx] = el;
                }}
                d={d}
                fill="none"
                stroke={screen.colorHex}
                strokeWidth={isMobile ? 2.8 : 3.2}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                opacity={0.95}
              />
              <circle
                ref={(el) => {
                  beadRefs.current[idx] = el;
                }}
                cx={0}
                cy={0}
                r={isMobile ? 5 : 6.5}
                fill={screen.colorHex}
                opacity={0}
              />
            </g>
          );
        })}
      </svg>

      {/* Subtle side vignettes active during horizontal showcase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-6 sm:w-24 lg:w-36 bg-gradient-to-r from-[#161b1a] to-transparent transition-opacity duration-300"
        style={{ opacity: inShowcasePhase ? 1 : 0 }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-6 sm:w-24 lg:w-36 bg-gradient-to-l from-[#161b1a] to-transparent transition-opacity duration-300"
        style={{ opacity: inShowcasePhase ? 1 : 0 }}
      />

      {/* Five Unified Screen Elements (travel paths -> pile -> zoom -> horizontal showcase) */}
      <div className="pointer-events-none absolute inset-0">
        {HOMEMATE_SCREENS.map((screen, idx) => (
          <div
            key={screen.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="absolute left-0 top-0 will-change-transform"
            style={{ opacity: 0, zIndex: PATH_SPECS[idx].zIndex }}
          >
            <ScreenFrame screen={screen} priority />
          </div>
        ))}
      </div>

      {/* Bottom Minimal Label — Horizontal Showcase */}
      <div
        ref={bottomShowcaseLabelRef}
        style={{ opacity: 0 }}
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex flex-col items-center px-5 text-center sm:bottom-7"
      >
        <p className="font-display text-base font-semibold text-[#e4e6e1] sm:text-xl">
          {SHORT_LABELS[activeShowcaseIdx]}
        </p>
        <p className="mt-1 text-[11px] text-[#707974] sm:hidden">
          Swipe or scroll to inspect screens
        </p>
      </div>
    </section>
  );
};
