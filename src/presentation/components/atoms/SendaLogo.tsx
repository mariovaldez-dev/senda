interface SendaLogoProps {
  readonly showWordmark?: boolean;
  readonly size?: number;
}

/**
 * Vector Senda brand mark (tilted double-petal heart sprout + dot) in Obsidian Peach & Ivory.
 */
export function SendaLogo({
  showWordmark = true,
  size = 28,
}: SendaLogoProps) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M23 43c3-8 5-14 2-19-4-7-12-7-14-2-2 5 3 13 12 21z"
          fill="#F2A388"
        />
        <path
          d="M24 42c8-5 17-9 20-16 2-5-1-11-7-10-6 1-10 8-13 26z"
          fill="#FFF8F4"
        />
        <circle cx="38" cy="48" r="5.5" fill="#F2A388" />
      </svg>
      {showWordmark && (
        <span className="text-base font-bold tracking-tight text-white">
          Senda
        </span>
      )}
    </span>
  );
}
