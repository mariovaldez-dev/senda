'use client';

import { AnimatePresence, motion } from 'motion/react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';

const QUICK_EMOJIS: readonly string[] = ['❤️', '🥰', '😂', '🥺', '🔥', '😍'];
const LONG_PRESS_MS = 420;

interface NoteReactionCardProps {
  readonly reaction?: string;
  readonly disabled?: boolean;
  readonly backgroundColor: string;
  readonly staggerIndex: number;
  readonly onReact: (reaction: string | null) => Promise<void>;
  readonly onOpenPreview?: () => void;
  readonly children: ReactNode;
}

/**
 * Note card with Facebook-style long-press floating emoji reaction dock and custom `+` keyboard input.
 */
export function NoteReactionCard({
  reaction,
  disabled = false,
  backgroundColor,
  staggerIndex,
  onReact,
  onOpenPreview,
  children,
}: NoteReactionCardProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customEmoji, setCustomEmoji] = useState('');

  const pressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const startPosRef = useRef<{ readonly x: number; readonly y: number } | null>(
    null,
  );
  const customInputRef = useRef<HTMLInputElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => {
    if (!showPicker) {
      return undefined;
    }
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
        setShowPicker(false);
        setShowCustomInput(false);
        setCustomEmoji('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [showPicker]);

  useEffect(() => {
    if (showCustomInput) {
      window.setTimeout(() => customInputRef.current?.focus(), 40);
    }
  }, [showCustomInput]);

  const handleStartPress = (
    target: EventTarget | null,
    clientX: number,
    clientY: number,
  ) => {
    if (disabled) {
      return;
    }
    if (target instanceof HTMLElement && target.closest('button, input, audio')) {
      return;
    }
    clearPressTimer();
    longPressedRef.current = false;
    startPosRef.current = { x: clientX, y: clientY };
    pressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(12);
      }
      setShowPicker(true);
      startPosRef.current = null;
    }, LONG_PRESS_MS);
  };

  const handleMovePress = (clientX: number, clientY: number) => {
    if (!startPosRef.current) {
      return;
    }
    const dx = Math.abs(clientX - startPosRef.current.x);
    const dy = Math.abs(clientY - startPosRef.current.y);
    if (dx > 10 || dy > 10) {
      clearPressTimer();
    }
  };

  const handleSelectEmoji = (emoji: string) => {
    const next = reaction === emoji ? null : emoji;
    setShowPicker(false);
    setShowCustomInput(false);
    setCustomEmoji('');
    void onReact(next);
  };

  const handleCustomChange = (value: string) => {
    setCustomEmoji(value);
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    const chars = Array.from(trimmed);
    const lastChar = chars[chars.length - 1];
    if (lastChar) {
      handleSelectEmoji(lastChar);
    }
  };

  return (
    <div
      ref={cardRef}
      onClick={(e) => {
        if (longPressedRef.current) {
          longPressedRef.current = false;
          return;
        }
        if (disabled || showPicker || !onOpenPreview) {
          return;
        }
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('button, input, audio')
        ) {
          return;
        }
        onOpenPreview();
      }}
      onPointerDown={(e) => handleStartPress(e.target, e.clientX, e.clientY)}
      onPointerUp={clearPressTimer}
      onPointerCancel={clearPressTimer}
      onPointerMove={(e) => handleMovePress(e.clientX, e.clientY)}
      onContextMenu={(e) => {
        if (!disabled) {
          e.preventDefault();
          setShowPicker(true);
        }
      }}
      style={
        {
          '--stagger': staggerIndex,
          backgroundColor,
        } as CSSProperties
      }
      className={`animate-stagger-item relative break-inside-avoid select-none space-y-2.5 rounded-[20px] border border-white/10 p-4 ${
        onOpenPreview && !disabled ? 'cursor-pointer' : ''
      }`}
    >
      {/* Floating FB-style Reaction Dock */}
      <AnimatePresence>
        {showPicker && !disabled && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 6 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="absolute -top-12 left-2 z-30 flex items-center gap-1 rounded-full border border-white/15 bg-[#18181D]/95 px-2 py-1.5 shadow-2xl backdrop-blur-xl"
          >
            {!showCustomInput ? (
              <>
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleSelectEmoji(emoji)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-base transition-transform hover:scale-125 active:scale-90 ${reaction === emoji ? 'bg-white/20' : ''
                      }`}
                  >
                    {emoji}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowCustomInput(true)}
                  aria-label="Elegir otro emoji desde el teclado"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white transition-transform hover:bg-white/20 active:scale-90"
                >
                  +
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5 px-1">
                <input
                  ref={customInputRef}
                  type="text"
                  value={customEmoji}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  placeholder="Elige un emoji..."
                  className="w-28 bg-transparent px-2 py-1 text-xs text-white outline-none placeholder:text-white/45"
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomInput(false);
                    setCustomEmoji('');
                  }}
                  className="rounded-full px-2 py-1 text-[11px] text-white/60 hover:text-white"
                >
                  ✕
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {children}

      {!disabled && (
        <div className="flex items-center justify-between pt-0.5">
          {reaction ? (
            <button
              type="button"
              onClick={() => setShowPicker((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 text-xs shadow-sm transition-transform active:scale-95"
            >
              <span>{reaction}</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => setShowPicker((prev) => !prev)}
            aria-label="Reaccionar a esta nota"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-black/25 text-white/55 transition-colors hover:bg-black/45 hover:text-white"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M8 14s1.5 2 4 2 4-2 4-2" />
              <line x1="9" y1="9" x2="9.01" y2="9" />
              <line x1="15" y1="9" x2="15.01" y2="9" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
