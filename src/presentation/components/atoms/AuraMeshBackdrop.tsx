'use client';

interface AuraMeshBackdropProps {
  readonly variant?: 'bottom' | 'fullscreen';
}

/**
 * Ambient blurred mesh gradient driven by the active Aura CSS variables.
 */
export function AuraMeshBackdrop({
  variant = 'bottom',
}: AuraMeshBackdropProps) {
  if (variant === 'fullscreen') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="animate-aura-float absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-45 blur-[95px]"
          style={{ background: 'var(--aura-primary)' }}
        />
        <div
          className="animate-aura-float absolute top-1/3 -right-24 h-80 w-80 rounded-full opacity-35 blur-[100px]"
          style={{
            background: 'var(--aura-secondary)',
            animationDelay: '-6s',
          }}
        />
        <div
          className="animate-aura-float absolute -bottom-24 left-1/4 h-72 w-72 rounded-full opacity-35 blur-[95px]"
          style={{
            background: 'var(--aura-accent)',
            animationDelay: '-10s',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 h-72 overflow-hidden"
    >
      <div
        className="animate-aura-float mx-auto h-56 w-[90%] max-w-md translate-y-24 rounded-full opacity-35 blur-[90px]"
        style={{
          background:
            'radial-gradient(circle at 30% 50%, var(--aura-primary), var(--aura-secondary) 55%, var(--aura-accent))',
        }}
      />
    </div>
  );
}
