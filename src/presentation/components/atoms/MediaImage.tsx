import Image from 'next/image';

interface MediaImageProps {
  readonly src: string;
  readonly alt: string;
  readonly className?: string;
}

/**
 * Reusable image atom using next/image with unoptimized external URL support.
 */
export function MediaImage({ src, alt, className = '' }: MediaImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 480px) 100vw, 430px"
      className={`object-cover ${className}`}
    />
  );
}
