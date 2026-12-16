import type { ReactNode } from 'react';

interface GlassCardProps {
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * Elevated Bento surface card with 22px radius and hairline border.
 */
export function GlassCard({ children, className = '' }: GlassCardProps) {
  return (
    <div
      className={`rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}
