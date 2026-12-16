'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface BottomSheetProps {
  readonly isOpen: boolean;
  readonly title?: string;
  readonly size?: 'compact' | 'form';
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/**
 * Animated iOS-style Bottom Sheet with AnimatePresence & drag-to-close physics.
 */
export function BottomSheet({
  isOpen,
  title,
  size = 'compact',
  onClose,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title ?? 'Panel'}
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
        >
          <motion.button
            type="button"
            aria-label="Cerrar panel"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            drag="y"
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.45 }}
            onDragEnd={(_event, info) => {
              if (info.offset.y > 90 || info.velocity.y > 420) {
                onClose();
              }
            }}
            className={`relative z-10 flex max-h-[92dvh] w-full max-w-[430px] flex-col rounded-t-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 pt-3 shadow-2xl sm:rounded-[28px] ${
              size === 'form' ? 'min-h-[62dvh] pb-16' : 'pb-8'
            }`}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 shrink-0 cursor-grab rounded-full bg-white/25 active:cursor-grabbing" />

            {title && (
              <div className="mb-4 flex shrink-0 items-center justify-between">
                <h3 className="text-base font-bold tracking-tight">{title}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-xs text-[var(--ink-secondary)]"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto pb-8">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
