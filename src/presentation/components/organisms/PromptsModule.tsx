'use client';

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { useState } from 'react';
import type {
  CoupleGameAnswer,
  CoupleWorkspaceSnapshot,
  DailyPrompt,
} from '@/domain/entities';
import { uploadCoupleDoodle } from '@/infrastructure/supabase/storage-uploader';
import { AuraMeshBackdrop } from '@/presentation/components/atoms/AuraMeshBackdrop';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';
import { CoupleQuizSection } from '@/presentation/components/molecules/CoupleQuizSection';
import { DoodleCanvas } from '@/presentation/components/molecules/DoodleCanvas';

type ExplorarView = 'hub' | 'doodle' | 'games' | 'quiz' | 'history' | 'more';

interface CoupleGameCard {
  readonly id: string;
  readonly kind: '¿Qué prefieres?' | '¿Quién es más probable?';
  readonly prompt: string;
  readonly options: readonly string[];
}

const MINI_GAME_CARDS: readonly CoupleGameCard[] = [
  {
    id: 'game-1',
    kind: '¿Qué prefieres?',
    prompt: 'Escapada de fin de semana ideal juntos:',
    options: ['Cabaña en el bosque con café', 'Playa viendo el atardecer'],
  },
  {
    id: 'game-2',
    kind: '¿Quién es más probable?',
    prompt: '¿Quién se queda dormido primero viendo una película?',
    options: ['Yo', 'Mi pareja', 'Los dos al mismo tiempo'],
  },
  {
    id: 'game-3',
    kind: '¿Qué prefieres?',
    prompt: 'Plan de viernes por la noche:',
    options: ['Cocinar pasta y poner vinilos', 'Salir a un lugar nuevo sin plan'],
  },
  {
    id: 'game-4',
    kind: '¿Quién es más probable?',
    prompt: '¿Quién toma más fotos secretas del otro?',
    options: ['Yo', 'Mi pareja'],
  },
  {
    id: 'game-5',
    kind: '¿Qué prefieres?',
    prompt: 'Siguiente gran aventura juntos:',
    options: ['Roadtrip improvisado', 'Viaje internacional planeado'],
  },
];

interface SwipeableGameCardProps {
  readonly card: CoupleGameCard;
  readonly indexLabel: string;
  readonly selectedOption: string | null;
  readonly gameAnswer?: CoupleGameAnswer;
  readonly onSelectOption: (opt: string) => void;
  readonly onNext: () => void;
}

function SwipeableGameCard({
  card,
  indexLabel,
  selectedOption,
  gameAnswer,
  onSelectOption,
  onNext,
}: SwipeableGameCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-160, 0, 160], [-8, 0, 8]);
  const opacity = useTransform(x, [-220, -120, 0, 120, 220], [0.4, 1, 1, 1, 0.4]);

  return (
    <motion.div
      style={{ x, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.65}
      onDragEnd={(_event, info) => {
        if (Math.abs(info.offset.x) > 85 || Math.abs(info.velocity.x) > 400) {
          onNext();
        }
      }}
      initial={{ scale: 0.94, opacity: 0, y: 12 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.92, opacity: 0, y: -12 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className="cursor-grab active:cursor-grabbing"
    >
      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--aura-accent)]">
            {card.kind} · DESLIZA ↔
          </span>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {indexLabel}
          </span>
        </div>

        <h3 className="text-2xl font-semibold leading-snug tracking-tight">
          {card.prompt}
        </h3>

        <div className="space-y-2.5">
          {card.options.map((option) => {
            const isSelected = (gameAnswer?.myOption ?? selectedOption) === option;
            const isPartnerPick =
              gameAnswer?.isUnlocked && gameAnswer.partnerOption === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onSelectOption(option)}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition-all active:scale-[0.98] ${
                  isSelected
                    ? 'border-[var(--ink-primary)] bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:border-[var(--aura-accent)]/50'
                }`}
              >
                <span>{option}</span>
                {isPartnerPick && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isSelected
                        ? 'bg-black/15 text-black'
                        : 'bg-[#F2A388]/20 text-[#F2A388]'
                    }`}
                  >
                    {gameAnswer.partnerName}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {gameAnswer && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-center text-xs">
            {gameAnswer.isUnlocked ? (
              <span
                className={
                  gameAnswer.isMatched
                    ? 'font-semibold text-emerald-300'
                    : 'text-[var(--ink-secondary)]'
                }
              >
                {gameAnswer.isMatched
                  ? 'Coincidieron en esta ronda'
                  : `${gameAnswer.partnerName} eligió otra opción`}
              </span>
            ) : (
              <span className="text-[var(--ink-secondary)]">
                Esperando a que {gameAnswer.partnerName} elija
              </span>
            )}
          </div>
        )}

        <PillButton fullWidth variant="glass" onClick={onNext}>
          Siguiente ronda →
        </PillButton>
      </GlassCard>
    </motion.div>
  );
}

interface PromptsModuleProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly initialTab?: 'daily' | 'games' | 'history';
  readonly onAnswerPrompt: (promptId: string, answer: string) => Promise<void>;
  readonly onAnswerGame: (gameId: string, option: string) => Promise<void>;
  readonly onAddQuiz: (input: {
    readonly question: string;
    readonly options: readonly string[];
    readonly correctIndex: number;
  }) => Promise<void>;
  readonly onAnswerQuiz: (quizId: string, guessIndex: number) => Promise<void>;
  readonly onDeleteQuiz: (quizId: string) => Promise<void>;
  readonly onSaveDoodleNote: (input: {
    readonly content: string;
    readonly isPinned: boolean;
    readonly doodleUrl: string;
  }) => Promise<void>;
  readonly onDoneToHome: () => void;
}

/**
 * Explorar Hub: Featured Daily Prompt + Submodule Cards (Doodle, Mini-games, Quiz, Diary, Extra Prompts).
 */
export function PromptsModule({
  workspace,
  initialTab = 'daily',
  onAnswerPrompt,
  onAnswerGame,
  onAddQuiz,
  onAnswerQuiz,
  onDeleteQuiz,
  onSaveDoodleNote,
  onDoneToHome,
}: PromptsModuleProps) {
  const [view, setView] = useState<ExplorarView>(
    initialTab === 'games'
      ? 'games'
      : initialTab === 'history'
        ? 'history'
        : 'hub',
  );
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [completedPrompt, setCompletedPrompt] = useState<DailyPrompt | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);

  // Mini-games state
  const [gameIndex, setGameIndex] = useState(0);
  const [selectedGameOption, setSelectedGameOption] = useState<string | null>(
    null,
  );

  // Doodle submodule state
  const [doodleBlob, setDoodleBlob] = useState<Blob | null>(null);
  const [doodleCaption, setDoodleCaption] = useState('');
  const [pinDoodle, setPinDoodle] = useState(true);
  const [isSavingDoodle, setIsSavingDoodle] = useState(false);
  const [doodleSavedToast, setDoodleSavedToast] = useState(false);

  const currentGame = MINI_GAME_CARDS[gameIndex % MINI_GAME_CARDS.length];
  const todayPrompt = workspace.prompts[0];
  const extraPrompts = workspace.prompts.slice(1);

  const handleSubmitAnswer = async (prompt: DailyPrompt) => {
    if (!draftAnswer.trim()) {
      return;
    }
    setIsSaving(true);
    try {
      await onAnswerPrompt(prompt.id, draftAnswer);
      setCompletedPrompt({
        ...prompt,
        myAnswer: draftAnswer.trim(),
        isUnlocked: Boolean(prompt.partnerAnswer),
      });
      setDraftAnswer('');
      setSelectedPromptId(null);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendDoodle = async () => {
    if (!doodleBlob || isSavingDoodle) {
      return;
    }
    setIsSavingDoodle(true);
    try {
      const doodleUrl = await uploadCoupleDoodle({
        blob: doodleBlob,
        coupleSpaceId: workspace.space.id,
      });
      await onSaveDoodleNote({
        content: doodleCaption.trim() || 'Dibujo rápido',
        isPinned: pinDoodle,
        doodleUrl,
      });
      setDoodleBlob(null);
      setDoodleCaption('');
      setDoodleSavedToast(true);
      window.setTimeout(() => {
        setDoodleSavedToast(false);
        setView('hub');
      }, 1100);
    } finally {
      setIsSavingDoodle(false);
    }
  };

  const renderPromptCard = (prompt: DailyPrompt) => {
    const isEditing = selectedPromptId === prompt.id;
    return (
      <GlassCard key={prompt.id} className="space-y-3.5 p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--aura-accent)]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                prompt.isUnlocked ? 'bg-[#C4B5FD]' : 'bg-[var(--aura-accent)]'
              }`}
            />
            {prompt.isUnlocked
              ? 'PREGUNTA DE HOY · DESBLOQUEADA'
              : 'RESPUESTA PENDIENTE'}
          </span>
          {prompt.isUnlocked ? (
            <span className="text-[11px] text-[var(--ink-muted)]">
              {prompt.category}
            </span>
          ) : (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-[var(--ink-muted)]"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          )}
        </div>

        <h3 className="text-xl font-semibold leading-snug tracking-tight text-[var(--ink-primary)]">
          {prompt.question}
        </h3>

        {prompt.isUnlocked ? (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-[11px] font-bold text-white">
                  {workspace.profile.displayName.slice(0, 1).toUpperCase()}
                </span>
                <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                  {workspace.profile.displayName}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {prompt.myAnswer}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2A388] text-[11px] font-bold text-black">
                  {prompt.partnerName.slice(0, 1).toUpperCase()}
                </span>
                <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                  {prompt.partnerName}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {prompt.partnerAnswer}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {prompt.partnerAnswer && (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <p className="text-xs text-[var(--ink-secondary)]">
                  {prompt.partnerName} ya respondió.{' '}
                  <span className="select-none blur-[4px]">
                    {prompt.partnerAnswer}
                  </span>
                </p>
              </div>
            )}

            {isEditing ? (
              <div className="space-y-2.5">
                <textarea
                  rows={2}
                  value={draftAnswer}
                  onChange={(e) => setDraftAnswer(e.target.value)}
                  placeholder="Escribe tu respuesta para revelar la suya..."
                  className="w-full resize-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
                <div className="flex gap-2">
                  <PillButton
                    fullWidth
                    disabled={!draftAnswer.trim() || isSaving}
                    onClick={() => void handleSubmitAnswer(prompt)}
                  >
                    {isSaving ? 'Guardando...' : 'Responder y revelar'}
                  </PillButton>
                  <PillButton
                    variant="glass"
                    onClick={() => {
                      setSelectedPromptId(null);
                      setDraftAnswer('');
                    }}
                  >
                    Cancelar
                  </PillButton>
                </div>
              </div>
            ) : (
              <PillButton
                fullWidth
                onClick={() => setSelectedPromptId(prompt.id)}
              >
                Responder para revelar
              </PillButton>
            )}
          </div>
        )}
      </GlassCard>
    );
  };

  if (completedPrompt) {
    return (
      <section className="animate-chapter-enter relative flex min-h-[75vh] flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
        <AuraMeshBackdrop variant="fullscreen" />

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCompletedPrompt(null)}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
          >
            ✕
          </button>
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--aura-accent)]">
            RACHA ACTUALIZADA
          </span>
        </div>

        <div className="relative z-10 space-y-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            ¡Qué gran momento!
          </h2>

          <div className="grid grid-cols-3 gap-2.5">
            <GlassCard className="p-3.5">
              <p className="text-2xl font-bold tabular-nums">
                {workspace.space.streakDays}
              </p>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Días Racha
              </p>
            </GlassCard>
            <GlassCard className="p-3.5">
              <p className="text-2xl font-bold tabular-nums">
                {workspace.memories.length}
              </p>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Recuerdos
              </p>
            </GlassCard>
            <GlassCard className="p-3.5">
              <p className="text-2xl font-bold tabular-nums">
                {workspace.notes.length}
              </p>
              <p className="text-[11px] text-[var(--ink-secondary)]">Notas</p>
            </GlassCard>
          </div>

          <div className="space-y-2 text-left">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              PREGUNTA DEL DÍA
            </p>
            <p className="text-base font-semibold">{completedPrompt.question}</p>
            <GlassCard className="space-y-2 p-4">
              <p className="text-xs text-[var(--ink-primary)]">
                <strong className="text-[var(--aura-accent)]">
                  {workspace.profile.displayName}:
                </strong>{' '}
                {completedPrompt.myAnswer}
              </p>
              {completedPrompt.partnerAnswer && (
                <p className="text-xs text-[var(--ink-secondary)]">
                  <strong className="text-[var(--ink-primary)]">
                    {completedPrompt.partnerName}:
                  </strong>{' '}
                  {completedPrompt.partnerAnswer}
                </p>
              )}
            </GlassCard>
          </div>
        </div>

        <div className="relative z-10 pt-4">
          <PillButton
            fullWidth
            onClick={() => {
              setCompletedPrompt(null);
              onDoneToHome();
            }}
          >
            Listo
          </PillButton>
        </div>
      </section>
    );
  }

  return (
    <section className="animate-chapter-enter space-y-5">
      {/* Header */}
      {view === 'hub' ? (
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold tracking-tight">Explorar</h2>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--aura-accent)] tabular-nums">
            {workspace.space.streakDays} días seguidos
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('hub')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--ink-primary)]"
            aria-label="Volver a Explorar"
          >
            ‹
          </button>
          <h2 className="text-2xl font-bold tracking-tight">
            {view === 'doodle'
              ? 'Dibujo rápido'
              : view === 'games'
                ? 'Mini-juegos'
                : view === 'quiz'
                  ? 'Quiz en pareja'
                  : view === 'history'
                    ? 'Diario de respuestas'
                    : 'Más preguntas'}
          </h2>
        </div>
      )}

      {/* HUB VIEW */}
      {view === 'hub' && (
        <div className="space-y-5">
          {todayPrompt && renderPromptCard(todayPrompt)}

          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Actividades y dinámicas
            </p>
            <div className="grid grid-cols-2 gap-3">
              {/* Submodule: Doodle Canvas */}
              <button
                type="button"
                onClick={() => setView('doodle')}
                className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2A388]/15 text-[#F2A388]">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 19l7-7 3 3-7 7-3-3z" />
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                  </svg>
                </span>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Dibujo rápido
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    Dibuja y fíjalo en su inicio
                  </p>
                </div>
              </button>

              {/* Submodule: Mini-games */}
              <button
                type="button"
                onClick={() => setView('games')}
                className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C4B5FD]/15 text-[#C4B5FD]">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                  </svg>
                </span>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Mini-juegos
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    ¿Qué prefieres? en vivo
                  </p>
                </div>
              </button>

              {/* Submodule: Quiz */}
              <button
                type="button"
                onClick={() => setView('quiz')}
                className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#93C5FD]/15 text-[#93C5FD]">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </span>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Quiz en pareja
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {(workspace.quizzes ?? []).length} preguntas creadas
                  </p>
                </div>
              </button>

              {/* Submodule: Diary */}
              <button
                type="button"
                onClick={() => setView('history')}
                className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDA4AF]/15 text-[#FDA4AF]">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </span>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Diario
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {(workspace.pastPrompts ?? []).length} respondidas
                  </p>
                </div>
              </button>
            </div>

            {extraPrompts.length > 0 && (
              <button
                type="button"
                onClick={() => setView('more')}
                className="flex w-full items-center justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-left transition-transform active:scale-[0.99]"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Explorar más preguntas ({extraPrompts.length})
                  </p>
                  <p className="text-[11px] text-[var(--ink-secondary)]">
                    Temas extra para seguir platicando hoy
                  </p>
                </div>
                <span className="text-sm text-[var(--ink-muted)]">›</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUBMODULE: DOODLE CANVAS */}
      {view === 'doodle' && (
        <GlassCard className="space-y-3 p-3.5">
          {doodleSavedToast && (
            <div className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-center text-xs font-medium text-emerald-300">
              ✓ Dibujo enviado a su espacio
            </div>
          )}

          <DoodleCanvas size="fullscreen" onChange={setDoodleBlob} />

          <input
            type="text"
            value={doodleCaption}
            onChange={(e) => setDoodleCaption(e.target.value)}
            placeholder="Mensaje corto opcional..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
          />

          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={pinDoodle}
              onChange={(e) => setPinDoodle(e.target.checked)}
            />
            Fijar dibujo en Inicio
          </label>

          <PillButton
            fullWidth
            disabled={!doodleBlob || isSavingDoodle}
            onClick={() => void handleSendDoodle()}
          >
            {isSavingDoodle ? (
              <>
                <Spinner /> Enviando dibujo...
              </>
            ) : (
              'Enviar dibujo'
            )}
          </PillButton>
        </GlassCard>
      )}

      {/* SUBMODULE: MINI-GAMES */}
      {view === 'games' && currentGame && (
        <div className="relative pt-2">
          <div
            aria-hidden="true"
            className="mx-3 -mb-5 h-8 rounded-t-[22px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60"
          />
          <AnimatePresence mode="wait">
            <SwipeableGameCard
              key={currentGame.id}
              card={currentGame}
              indexLabel={`${(gameIndex % MINI_GAME_CARDS.length) + 1} / ${MINI_GAME_CARDS.length}`}
              selectedOption={selectedGameOption}
              gameAnswer={workspace.gameAnswers?.find(
                (g) => g.gameId === currentGame.id,
              )}
              onSelectOption={(opt) => {
                setSelectedGameOption(opt);
                void onAnswerGame(currentGame.id, opt);
              }}
              onNext={() => {
                setSelectedGameOption(null);
                setGameIndex((prev) => prev + 1);
              }}
            />
          </AnimatePresence>
        </div>
      )}

      {/* SUBMODULE: COUPLE QUIZ */}
      {view === 'quiz' && (
        <CoupleQuizSection
          quizzes={workspace.quizzes ?? []}
          onAddQuiz={onAddQuiz}
          onAnswerQuiz={onAnswerQuiz}
          onDeleteQuiz={onDeleteQuiz}
        />
      )}

      {/* SUBMODULE: PAST PROMPTS DIARY */}
      {view === 'history' && (
        <div className="space-y-3">
          {(workspace.pastPrompts ?? []).length > 0 ? (
            (workspace.pastPrompts ?? []).map((entry) => (
              <GlassCard key={entry.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
                  <span className="text-[var(--aura-accent)]">
                    {entry.category}
                  </span>
                  <span>{entry.promptDate}</span>
                </div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  {entry.question}
                </p>
                <div className="space-y-1.5 text-xs">
                  {entry.myAnswer && (
                    <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-[var(--ink-primary)]">
                      <strong className="text-[#C4B5FD]">
                        {workspace.profile.displayName}:
                      </strong>{' '}
                      {entry.myAnswer}
                    </p>
                  )}
                  {entry.partnerAnswer && (
                    <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-[var(--ink-secondary)]">
                      <strong className="text-[#F2A388]">
                        {entry.partnerName}:
                      </strong>{' '}
                      {entry.partnerAnswer}
                    </p>
                  )}
                </div>
              </GlassCard>
            ))
          ) : (
            <GlassCard className="p-6 text-center text-xs text-[var(--ink-secondary)]">
              Aquí aparecerá su historial de preguntas respondidas juntos.
            </GlassCard>
          )}
        </div>
      )}

      {/* SUBMODULE: MORE PROMPTS */}
      {view === 'more' && (
        <div className="space-y-4">
          {extraPrompts.map((prompt) => renderPromptCard(prompt))}
        </div>
      )}
    </section>
  );
}
