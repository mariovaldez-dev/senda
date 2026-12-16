'use client';

import { animate, AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import type { AuthUserSummary } from '@/presentation/hooks/useCoupleWorkspace';
import { AuraMeshBackdrop } from '@/presentation/components/atoms/AuraMeshBackdrop';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { SendaLogo } from '@/presentation/components/atoms/SendaLogo';

interface SendaLandingPageProps {
  readonly authUser: AuthUserSummary | null;
  readonly onSignInWithGoogle: () => Promise<void>;
  readonly onStartCreate: () => void;
  readonly onStartJoin: () => void;
}

const VIEWPORT = { once: true, amount: 0.25 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Editorial, tactile landing page showcasing real Senda UI previews with motion.
 */
export function SendaLandingPage({
  authUser,
  onSignInWithGoogle,
  onStartCreate,
  onStartJoin,
}: SendaLandingPageProps) {
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(true);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const handleScrollToShowcase = () => {
    const target = document.getElementById('showcase');
    if (!target) {
      return;
    }
    const targetY = target.getBoundingClientRect().top + window.scrollY - 12;
    animate(window.scrollY, targetY, {
      duration: 0.85,
      ease: EASE,
      onUpdate: (latest) => {
        window.scrollTo(0, latest);
      },
    });
  };

  const renderPrimaryActions = () => {
    if (!authUser) {
      return (
        <PillButton fullWidth onClick={() => void onSignInWithGoogle()}>
          Continuar con Google
        </PillButton>
      );
    }
    return (
      <>
        <p className="text-center font-mono text-[11px] text-emerald-300">
          ✓ Sesión iniciada: {authUser.email}
        </p>
        <PillButton fullWidth onClick={onStartCreate}>
          Crear nuestro espacio →
        </PillButton>
        <PillButton fullWidth variant="glass" onClick={onStartJoin}>
          Ya tengo un código de pareja
        </PillButton>
      </>
    );
  };

  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden bg-[var(--bg-canvas)] text-white">
      {/* Hairline scroll progress */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-1/2 z-40 h-[2px] w-full max-w-[430px] -translate-x-1/2 origin-left bg-[#F2A388]"
      />

      {/* HERO */}
      <section className="relative flex min-h-dvh flex-col justify-between overflow-hidden">
        <motion.div
          initial={{ scale: 1.06, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: EASE }}
          className="absolute inset-0"
        >
          <MediaImage
            src="/images/onboarding-hero.jpg"
            alt="Senda — Espacio privado de pareja"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black" />
        <AuraMeshBackdrop variant="bottom" />

        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="relative z-10 flex items-center justify-between px-6 pt-12"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 backdrop-blur-md">
            <SendaLogo size={20} />
          </span>
          {!authUser && (
            <button
              type="button"
              onClick={() => void onSignInWithGoogle()}
              className="rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md transition hover:border-white/30 hover:bg-white/10"
            >
              Entrar
            </button>
          )}
        </motion.header>

        <div className="relative z-10 flex flex-col gap-5 px-6 pb-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
            className="space-y-2.5"
          >
            <p className="text-xs font-medium tracking-wide text-[#F2A388]">
              Espacio privado de pareja
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-white">
              Tu historia en Senda
            </h1>
            <p className="text-sm leading-relaxed text-white/75">
              Un refugio privado para compartir su día a día sin ruido ni redes sociales.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.22, ease: EASE }}
            className="flex flex-col gap-3"
          >
            {renderPrimaryActions()}
            <Link
              href="/privacidad"
              className="pt-1 text-center text-[11px] text-white/60 underline-offset-4 hover:text-white hover:underline"
            >
              Al continuar aceptas nuestro Aviso de Privacidad
            </Link>
          </motion.div>

          <motion.button
            type="button"
            onClick={handleScrollToShowcase}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            whileHover={{ opacity: 1 }}
            whileTap={{ scale: 0.88 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            aria-label="Explorar Senda"
            className="mx-auto flex cursor-pointer justify-center p-2 text-white/70"
          >
            <motion.svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path d="M6 9l6 6 6-6" />
            </motion.svg>
          </motion.button>
        </div>
      </section>

      {/* EDITORIAL SHOWCASE */}
      <div id="showcase" className="relative z-10 flex flex-col gap-10 px-5 pt-6 pb-16">
        {/* 1. Tactile Photo Card + Floating Dual Notes */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 0.7, ease: EASE }}
          className="space-y-3"
        >
          <div className="px-1">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Notas que viven en su inicio
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Cada quien fija su mensaje del día sin reemplazar el del otro.
            </p>
          </div>

          <div className="relative h-[260px] overflow-hidden rounded-[28px] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <MediaImage src="/images/home-hero.jpg" alt="Notas duales en Senda" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/20" />

            <div className="absolute inset-x-4 bottom-4 flex flex-col gap-2.5">
              <motion.div
                initial={{ opacity: 0, x: -18, rotate: -1 }}
                whileInView={{ opacity: 1, x: 0, rotate: -1 }}
                viewport={VIEWPORT}
                transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
                className="w-[82%] self-start rounded-2xl bg-[#18161A]/85 px-4 py-3 shadow-lg backdrop-blur-xl ring-1 ring-white/15"
              >
                <div className="flex items-center justify-between text-[10px] text-[#F2A388]">
                  <span className="font-medium">Sofía</span>
                  <span className="text-white/40">Fijada hoy</span>
                </div>
                <p className="mt-1 text-xs text-white/95">
                  Paso por ti a las 7 con café caliente.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 18, rotate: 1 }}
                whileInView={{ opacity: 1, x: 0, rotate: 1 }}
                viewport={VIEWPORT}
                transition={{ duration: 0.6, delay: 0.28, ease: EASE }}
                className="w-[82%] self-end rounded-2xl bg-[#FFF8F4] px-4 py-3 text-[#121014] shadow-xl"
              >
                <div className="flex items-center justify-between text-[10px] text-[#7C3AED]">
                  <span className="font-semibold">Mateo</span>
                  <span className="text-black/45">Ahora</span>
                </div>
                <p className="mt-1 text-xs font-medium">
                  Hoy fue un gran día contigo.
                </p>
              </motion.div>
            </div>
          </div>
        </motion.section>

        {/* 2. Interactive Tap-to-Reveal Daily Question */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 0.7, ease: EASE }}
          className="space-y-3"
        >
          <div className="px-1">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Un ritual diario
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Sus respuestas se desbloquean al contestar ambos.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAnswerRevealed((prev) => !prev)}
            className="w-full rounded-[26px] bg-gradient-to-br from-[#231B2E] via-[#141218] to-[#0D0C10] p-5 text-left shadow-xl ring-1 ring-white/10 transition active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-[#C4B5FD]">
                Pregunta de hoy
              </p>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F2A388]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F2A388]">
                Racha · 28 días
              </span>
            </div>
            <p className="mt-2 text-lg font-semibold leading-snug text-white">
              ¿Qué pequeño momento de esta semana te hizo sonreír?
            </p>

            <AnimatePresence mode="wait">
              {!isAnswerRevealed ? (
                <motion.div
                  key="prompt-cta"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white"
                >
                  <span>Toca para ver ejemplo de respuesta</span>
                  <span className="text-[#F2A388]">→</span>
                </motion.div>
              ) : (
                <motion.div
                  key="prompt-answer"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-4 rounded-2xl bg-black/45 p-3.5 ring-1 ring-white/10"
                >
                  <p className="text-[11px] font-medium text-[#F2A388]">
                    Respuesta de Sofía
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/85">
                    &ldquo;Cuando nos quedamos platicando en el coche escuchando lluvia.&rdquo;
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </motion.section>

        {/* 3. Asymmetric Bento Row: Music Widget + 3D Album */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 0.7, ease: EASE }}
          className="space-y-3"
        >
          <div className="px-1">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Álbumes y su banda sonora
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Guarden fotos por momentos y dedíquense canciones.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Mini Music Player Widget */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsPlayingPreview((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsPlayingPreview((prev) => !prev);
                }
              }}
              className="flex h-[144px] cursor-pointer flex-col justify-between rounded-[24px] bg-gradient-to-br from-[#2B1D1B] via-[#181214] to-[#100D10] p-4 ring-1 ring-white/10 transition active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#F2A388]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#F2A388]">
                  Dedicada
                </span>
                <div className="flex h-4 items-end gap-0.5">
                  {[0, 1, 2].map((bar) => (
                    <motion.span
                      key={bar}
                      animate={
                        isPlayingPreview
                          ? { height: ['35%', '100%', '45%'] }
                          : { height: '35%' }
                      }
                      transition={{
                        duration: 0.85,
                        repeat: Infinity,
                        delay: bar * 0.18,
                        ease: 'easeInOut',
                      }}
                      className="w-[3px] rounded-full bg-[#F2A388]"
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="truncate text-sm font-semibold text-white">
                  Yellow
                </p>
                <p className="truncate text-[11px] text-white/55">
                  Coldplay · Spotify
                </p>
              </div>
            </div>

            {/* Mini Album Card */}
            <div className="relative flex h-[144px] flex-col justify-between overflow-hidden rounded-[24px] bg-[#19181D] p-4 ring-1 ring-white/12">
              <div className="absolute inset-0 opacity-45">
                <MediaImage src="/images/onboarding-hero.jpg" alt="Álbum compartido" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
              <span className="relative z-10 w-fit rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-black">
                12 fotos
              </span>
              <div className="relative z-10">
                <p className="truncate text-sm font-semibold text-white">
                  Escapada juntos
                </p>
                <p className="truncate text-[11px] text-white/65">
                  Álbum compartido
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 4. Bright Atmospheric Date & Surprise Mode Card */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative h-[220px] overflow-hidden rounded-[28px] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
        >
          <MediaImage src="/images/dates-hero.jpg" alt="Fechas clave en pareja" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

          <div className="relative z-10 flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-[#FFF8F4] backdrop-blur-md ring-1 ring-white/15">
                Modo Sorpresa activo
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold tabular-nums text-black">
                En 12 días
              </span>
            </div>

            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white">
                Nuestro aniversario
              </h2>
              <p className="mt-0.5 text-xs text-white/75">
                Guarda ideas de regalo ocultas hasta que llegue el día.
              </p>
            </div>
          </div>
        </motion.section>

        {/* Subtle Editorial Closing */}
        <motion.footer
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={VIEWPORT}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex flex-col items-center gap-4 pt-4 text-center"
        >
          <SendaLogo size={24} />
          <p className="max-w-[260px] text-xs leading-relaxed text-white/55">
            Hecho para dos. Sin seguidores, sin anuncios y con control total de su privacidad.
          </p>
          <div className="w-full pt-1">{renderPrimaryActions()}</div>
          <Link
            href="/privacidad"
            className="text-[11px] text-white/45 underline-offset-4 hover:text-white hover:underline"
          >
            Aviso de Privacidad
          </Link>
        </motion.footer>
      </div>
    </main>
  );
}
