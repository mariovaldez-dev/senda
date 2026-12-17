'use client';

import { useState } from 'react';
import type { CoupleQuizQuestion } from '@/domain/entities';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { PillButton } from '@/presentation/components/atoms/PillButton';

interface CoupleQuizSectionProps {
  readonly quizzes: readonly CoupleQuizQuestion[];
  readonly onAddQuiz: (input: {
    readonly question: string;
    readonly options: readonly string[];
    readonly correctIndex: number;
  }) => Promise<void>;
  readonly onAnswerQuiz: (quizId: string, guessIndex: number) => Promise<void>;
  readonly onDeleteQuiz: (quizId: string) => Promise<void>;
}

/**
 * "¿Qué tanto me conoces?" Couple Trivia section.
 */
export function CoupleQuizSection({
  quizzes,
  onAddQuiz,
  onAnswerQuiz,
  onDeleteQuiz,
}: CoupleQuizSectionProps) {
  const [showCreator, setShowCreator] = useState(false);
  const [question, setQuestion] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const canSave =
    question.trim().length > 0 &&
    optA.trim().length > 0 &&
    optB.trim().length > 0 &&
    optC.trim().length > 0;

  const handleCreate = async () => {
    if (!canSave || isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      await onAddQuiz({
        question: question.trim(),
        options: [optA.trim(), optB.trim(), optC.trim()],
        correctIndex,
      });
      setQuestion('');
      setOptA('');
      setOptB('');
      setOptC('');
      setCorrectIndex(0);
      setShowCreator(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            ¿Qué tanto me conoces?
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Crea preguntas sobre ti para que tu pareja adivine.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreator((prev) => !prev)}
          className="shrink-0 rounded-full bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-ink)]"
        >
          {showCreator ? 'Cerrar' : '+ Crear'}
        </button>
      </div>

      {showCreator && (
        <GlassCard className="space-y-3 p-4">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ej. ¿Cuál es mi comida favorita?"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
          />

          <div className="space-y-2">
            {[
              { idx: 0, val: optA, set: setOptA, label: 'Opción A' },
              { idx: 1, val: optB, set: setOptB, label: 'Opción B' },
              { idx: 2, val: optC, set: setOptC, label: 'Opción C' },
            ].map((item) => (
              <div key={item.idx} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCorrectIndex(item.idx)}
                  aria-label={`Marcar ${item.label} como correcta`}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                    correctIndex === item.idx
                      ? 'border-emerald-400 bg-emerald-400 text-black'
                      : 'border-white/25 text-white/50'
                  }`}
                >
                  {correctIndex === item.idx ? '✓' : ''}
                </button>
                <input
                  type="text"
                  value={item.val}
                  onChange={(e) => item.set(e.target.value)}
                  placeholder={`${item.label} (toca el círculo si es la correcta)`}
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
                />
              </div>
            ))}
          </div>

          <PillButton
            fullWidth
            disabled={!canSave || isSaving}
            onClick={() => void handleCreate()}
          >
            {isSaving ? 'Guardando...' : 'Publicar pregunta'}
          </PillButton>
        </GlassCard>
      )}

      {quizzes.length > 0 ? (
        <div className="space-y-3">
          {quizzes.map((quiz) => {
            const answered = quiz.partnerGuessIndex !== undefined;
            return (
              <GlassCard key={quiz.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--aura-accent)]">
                    De {quiz.isMine ? 'ti' : quiz.authorName}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onDeleteQuiz(quiz.id)}
                    aria-label="Eliminar pregunta de quiz"
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    </svg>
                  </button>
                </div>

                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  {quiz.question}
                </p>

                <div className="space-y-1.5">
                  {quiz.options.map((opt, idx) => {
                    const isPicked = quiz.partnerGuessIndex === idx;
                    const isRight = answered && quiz.correctIndex === idx;
                    return (
                      <button
                        key={`${quiz.id}-${idx}`}
                        type="button"
                        disabled={quiz.isMine || answered}
                        onClick={() => void onAnswerQuiz(quiz.id, idx)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                          isRight
                            ? 'border-emerald-400/60 bg-emerald-500/15 font-semibold text-emerald-200'
                            : isPicked
                              ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                        }`}
                      >
                        <span>{opt}</span>
                        {isPicked && (
                          <span className="text-[10px]">
                            {quiz.isCorrect ? 'Acertó' : 'Falló'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-4 text-center text-xs text-[var(--ink-secondary)]">
          Aún no crean preguntas de quiz en pareja.
        </GlassCard>
      )}
    </div>
  );
}
