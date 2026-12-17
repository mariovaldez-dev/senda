'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { Note } from '@/domain/entities';
import { VoiceNotePlayer } from '@/presentation/components/molecules/VoiceNoteRecorder';

const QUICK_EMOJIS: readonly string[] = ['❤️', '🥰', '😂', '🥺', '🔥', '😍'];

interface NotePreviewModalProps {
  readonly note: Note | null;
  readonly onClose: () => void;
  readonly onReact?: (noteId: string, reaction: string | null) => Promise<void>;
  readonly onTogglePin?: (noteId: string) => Promise<void>;
  readonly onDelete?: (noteId: string) => Promise<void>;
}

/**
 * Full-screen preview modal for couple notes and full-size quick doodles.
 */
export function NotePreviewModal({
  note,
  onClose,
  onReact,
  onTogglePin,
  onDelete,
}: NotePreviewModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {note && (
        <motion.div
          key="note-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setConfirmDelete(false);
            onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <motion.div
            key={`note-preview-${note.id}`}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: note.cardColor ?? '#1B1A22' }}
            className="max-h-[88dvh] w-full max-w-[400px] space-y-4 overflow-y-auto rounded-[28px] border border-white/15 p-5 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--aura-accent)]">
                {note.isPinned ? `Fijada · ${note.authorName}` : note.authorName}
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onClose();
                }}
                aria-label="Cerrar vista previa"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/35 text-xs text-white/80 hover:bg-black/55 hover:text-white"
              >
                ✕
              </button>
            </div>

            {note.title && (
              <h3 className="text-xl font-bold leading-snug text-white">
                {note.title}
              </h3>
            )}

            {note.doodleUrl && (
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0C0C0F] p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={note.doodleUrl}
                  alt={note.title ?? 'Dibujo compartido'}
                  className="max-h-[52dvh] w-full object-contain"
                />
              </div>
            )}

            {note.content && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-white/90">
                {note.content}
              </p>
            )}

            {note.audioUrl && <VoiceNotePlayer src={note.audioUrl} />}

            {/* Quick Reactions */}
            {onReact && (
              <div className="flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-black/30 px-2.5 py-2">
                {QUICK_EMOJIS.map((emoji) => {
                  const active = note.reaction === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() =>
                        void onReact(note.id, active ? null : emoji)
                      }
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-base transition-transform active:scale-90 ${
                        active ? 'bg-white/20 scale-110' : 'hover:bg-white/10'
                      }`}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Footer actions */}
            {(onTogglePin || onDelete) && (
              <div className="flex items-center justify-between gap-2 pt-1">
                {onTogglePin ? (
                  <button
                    type="button"
                    onClick={() => void onTogglePin(note.id)}
                    className="rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-xs font-medium text-white/85 hover:bg-black/45"
                  >
                    {note.isPinned ? 'Desfijar de Inicio' : 'Fijar en Inicio'}
                  </button>
                ) : (
                  <span />
                )}

                {onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDelete) {
                        const id = note.id;
                        setConfirmDelete(false);
                        onClose();
                        void onDelete(id);
                      } else {
                        setConfirmDelete(true);
                      }
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      confirmDelete
                        ? 'border-rose-400 bg-rose-500 text-white'
                        : 'border-rose-500/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                    }`}
                  >
                    {confirmDelete ? '¿Confirmar?' : 'Eliminar'}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
