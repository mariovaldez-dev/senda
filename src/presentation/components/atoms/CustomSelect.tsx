'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface CustomSelectOption {
  readonly value: string;
  readonly label: string;
  readonly hint?: string;
}

interface CustomSelectProps {
  readonly label?: string;
  readonly value: string;
  readonly options: readonly CustomSelectOption[];
  readonly placeholder?: string;
  readonly onChange: (value: string) => void;
}

interface MenuPosition {
  readonly top: number;
  readonly left: number;
  readonly width: number;
}

/**
 * Custom Obsidian Aura dropdown select rendered via Portal to avoid backdrop-blur stacking traps.
 */
export function CustomSelect({
  label,
  value,
  options,
  placeholder = 'Seleccionar...',
  onChange,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);

  const selected = options.find((opt) => opt.value === value);

  const updateMenuPosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }
    setMenuPos({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  };

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleReposition = () => {
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen) {
      updateMenuPosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative space-y-1">
      {label && (
        <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </span>
      )}

      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left text-sm text-[var(--ink-primary)] transition-colors hover:border-[var(--aura-accent)]/60"
      >
        <span className={selected ? '' : 'text-[var(--ink-muted)]'}>
          {selected ? selected.label : placeholder}
        </span>
        <span
          className={`text-xs text-[var(--ink-secondary)] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          ▾
        </span>
      </button>

      {isOpen &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            style={{
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
            }}
            className="fixed z-[70] max-h-52 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-1.5 shadow-2xl backdrop-blur-2xl"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                        : 'text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.hint && (
                      <span
                        className={`text-[10px] ${
                          isSelected
                            ? 'text-[var(--cta-ink)]/70'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {opt.hint}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
