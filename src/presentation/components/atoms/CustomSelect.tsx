'use client';

import { useEffect, useRef, useState } from 'react';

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

/**
 * Custom Obsidian Aura dropdown select (replaces native browser <select>).
 */
export function CustomSelect({
  label,
  value,
  options,
  placeholder = 'Seleccionar...',
  onChange,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative space-y-1">
      {label && (
        <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </span>
      )}

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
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

      {isOpen && (
        <ul
          role="listbox"
          className="absolute right-0 left-0 z-40 mt-1.5 max-h-52 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-1.5 shadow-2xl backdrop-blur-2xl"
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
        </ul>
      )}
    </div>
  );
}
