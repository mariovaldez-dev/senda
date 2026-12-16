import type { ButtonHTMLAttributes, ReactNode } from 'react';

type PillVariant = 'primary' | 'glass' | 'ghost';

interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly children: ReactNode;
  readonly variant?: PillVariant;
  readonly fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<PillVariant, string> = {
  primary:
    'bg-[var(--cta-bg)] text-[var(--cta-ink)] hover:opacity-90 active:scale-[0.98]',
  glass:
    'bg-[var(--bg-elevated)]/85 text-[var(--ink-primary)] border border-[var(--border-subtle)] backdrop-blur-md hover:bg-[var(--bg-elevated)] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
};

/**
 * Tactile pill-shaped button used across Onboarding, Detail CTAs, and Dock actions.
 */
export function PillButton({
  children,
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  ...rest
}: PillButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 ${
        fullWidth ? 'w-full' : ''
      } ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
