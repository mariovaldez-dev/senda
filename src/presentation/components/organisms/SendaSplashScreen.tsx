'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

const SPLASH_DURATION_MS = 2100;

interface StardustParticle {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly delay: number;
  readonly duration: number;
  readonly driftY: number;
  readonly color: string;
}

interface TwinkleStar {
  readonly id: number;
  readonly top: string;
  readonly left: string;
  readonly size: number;
  readonly delay: number;
}

const STARDUST_PARTICLES: readonly StardustParticle[] = [
  { id: 1, x: -110, y: 40, size: 3, delay: 0.1, duration: 1.9, driftY: -36, color: '#F2A388' },
  { id: 2, x: 96, y: -54, size: 2.5, delay: 0.25, duration: 1.8, driftY: -28, color: '#FFF8F4' },
  { id: 3, x: -72, y: -88, size: 3.5, delay: 0.15, duration: 2.0, driftY: -32, color: '#C4B5FD' },
  { id: 4, x: 124, y: 32, size: 2, delay: 0.35, duration: 1.7, driftY: -26, color: '#F2A388' },
  { id: 5, x: -34, y: 102, size: 3, delay: 0.2, duration: 1.9, driftY: -40, color: '#FFF8F4' },
  { id: 6, x: 54, y: 92, size: 2.5, delay: 0.4, duration: 1.8, driftY: -34, color: '#C4B5FD' },
  { id: 7, x: -138, y: -18, size: 2, delay: 0.3, duration: 1.8, driftY: -22, color: '#FFF8F4' },
  { id: 8, x: 24, y: -116, size: 3, delay: 0.18, duration: 2.0, driftY: -28, color: '#F2A388' },
  { id: 9, x: -88, y: 78, size: 2, delay: 0.45, duration: 1.6, driftY: -30, color: '#C4B5FD' },
  { id: 10, x: 108, y: -96, size: 2.5, delay: 0.28, duration: 1.9, driftY: -24, color: '#F2A388' },
  { id: 11, x: 142, y: -12, size: 3, delay: 0.12, duration: 1.9, driftY: -30, color: '#FFF8F4' },
  { id: 12, x: -18, y: -134, size: 2, delay: 0.38, duration: 1.7, driftY: -26, color: '#C4B5FD' },
];

const TWINKLE_STARS: readonly TwinkleStar[] = [
  { id: 1, top: '-14%', left: '84%', size: 12, delay: 0.45 },
  { id: 2, top: '12%', left: '-18%', size: 10, delay: 0.62 },
  { id: 3, top: '88%', left: '92%', size: 9, delay: 0.78 },
  { id: 4, top: '76%', left: '-10%', size: 11, delay: 0.54 },
];

/**
 * Full-screen magical brand splash overlay rendered once on cold app launch.
 */
export function SendaSplashScreen() {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsVisible(false);
    }, SPLASH_DURATION_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="senda-splash"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.06,
            filter: 'blur(6px)',
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black select-none pointer-events-none"
          aria-hidden="true"
        >
          {/* Layer 1: Primary Breathing Nebula */}
          <motion.div
            initial={{ opacity: 0, scale: 0.55, rotate: -15 }}
            animate={{
              opacity: [0, 0.7, 0.55],
              scale: [0.55, 1.15, 1.08],
              rotate: [-15, 12, 24],
            }}
            transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-80 w-80 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(242,163,136,0.36) 0%, rgba(167,139,250,0.2) 48%, rgba(0,0,0,0) 74%)',
            }}
          />

          {/* Layer 2: Secondary Counter-Rotating Cosmic Glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7, rotate: 20 }}
            animate={{
              opacity: [0, 0.45, 0.35],
              scale: [0.7, 1.25, 1.12],
              rotate: [20, -18, -30],
            }}
            transition={{ duration: 2.0, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-96 w-96 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle at 60% 40%, rgba(196,181,253,0.24) 0%, rgba(251,113,133,0.14) 42%, rgba(0,0,0,0) 70%)',
            }}
          />

          {/* Floating Stardust Particles */}
          <div className="absolute inset-0 flex items-center justify-center">
            {STARDUST_PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                initial={{ opacity: 0, x: p.x, y: p.y, scale: 0 }}
                animate={{
                  opacity: [0, 0.9, 0.3, 0.85, 0],
                  y: p.y + p.driftY,
                  scale: [0, 1.25, 0.8, 1.1, 0],
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  ease: 'easeOut',
                }}
                className="absolute rounded-full"
                style={{
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  boxShadow: `0 0 10px ${p.color}`,
                }}
              />
            ))}
          </div>

          <div className="relative flex flex-col items-center gap-5">
            {/* Expanding Luminous Ripple & Orbital Ring */}
            <div className="relative flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0.65, scale: 0.45 }}
                animate={{ opacity: 0, scale: 1.95 }}
                transition={{ duration: 1.35, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-24 w-24 rounded-full border border-[#F2A388]/40"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.75, rotate: 0 }}
                animate={{ opacity: [0, 0.45, 0.25], scale: 1.32, rotate: 90 }}
                transition={{ duration: 1.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-24 w-24 rounded-full border border-dashed border-[#FFF8F4]/20"
              />

              {/* 4-Point Twinkle Sparkles */}
              {TWINKLE_STARS.map((star) => (
                <motion.svg
                  key={star.id}
                  width={star.size}
                  height={star.size}
                  viewBox="0 0 24 24"
                  fill="none"
                  className="absolute"
                  style={{ top: star.top, left: star.left }}
                  initial={{ opacity: 0, scale: 0, rotate: -25 }}
                  animate={{
                    opacity: [0, 1, 0.35, 0.9, 0],
                    scale: [0, 1.15, 0.75, 1, 0],
                    rotate: [0, 45, 90],
                  }}
                  transition={{
                    duration: 1.35,
                    delay: star.delay,
                    ease: 'easeInOut',
                  }}
                >
                  <path
                    d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                    fill="#FFF8F4"
                  />
                </motion.svg>
              ))}

              {/* Animated Senda Vector Mark with Soft Glow */}
              <motion.svg
                width={82}
                height={82}
                viewBox="0 0 64 64"
                fill="none"
                initial={{ scale: 0.86 }}
                animate={{ scale: [0.86, 1.03, 1] }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  filter: 'drop-shadow(0 0 22px rgba(242, 163, 136, 0.32))',
                }}
              >
                {/* Left Peach Petal */}
                <motion.path
                  d="M23 43c3-8 5-14 2-19-4-7-12-7-14-2-2 5 3 13 12 21z"
                  fill="#F2A388"
                  style={{ transformOrigin: '23px 43px' }}
                  initial={{ opacity: 0, scale: 0.25, rotate: -26 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 230,
                    damping: 17,
                    delay: 0.08,
                  }}
                />

                {/* Right Ivory Petal */}
                <motion.path
                  d="M24 42c8-5 17-9 20-16 2-5-1-11-7-10-6 1-10 8-13 26z"
                  fill="#FFF8F4"
                  style={{ transformOrigin: '24px 42px' }}
                  initial={{ opacity: 0, scale: 0.25, rotate: 24 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 215,
                    damping: 17,
                    delay: 0.2,
                  }}
                />

                {/* Orbiting Peach Dot */}
                <motion.circle
                  cx="38"
                  cy="48"
                  r="5.5"
                  fill="#F2A388"
                  style={{ transformOrigin: '38px 48px' }}
                  initial={{ opacity: 0, scale: 0, y: -12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 310,
                    damping: 14,
                    delay: 0.36,
                  }}
                />
              </motion.svg>
            </div>

            {/* Wordmark & Tagline with Blur-to-Sharp Magical Reveal */}
            <div className="flex flex-col items-center gap-1.5 text-center">
              <motion.span
                initial={{ opacity: 0, y: 12, filter: 'blur(8px)', letterSpacing: '0.14em' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)', letterSpacing: '-0.02em' }}
                transition={{
                  duration: 0.7,
                  delay: 0.52,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="bg-gradient-to-b from-white via-[#FFF8F4] to-[#F2A388] bg-clip-text text-4xl font-bold text-transparent"
              >
                Senda
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 6, letterSpacing: '0.14em' }}
                animate={{ opacity: 0.68, y: 0, letterSpacing: '0.24em' }}
                transition={{
                  duration: 0.65,
                  delay: 0.72,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-mono text-[10px] uppercase text-[#FFF8F4]"
              >
                Tu espacio en pareja
              </motion.span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
