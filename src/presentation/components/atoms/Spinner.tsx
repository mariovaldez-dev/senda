interface SpinnerProps {
  readonly className?: string;
}

/**
 * Minimalist loading spinner for async save actions.
 */
export function Spinner({ className = 'h-4 w-4' }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}
