'use client';

import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

interface MotionProviderProps {
  readonly children: ReactNode;
}

/**
 * Global MotionConfig respecting user prefers-reduced-motion preference.
 */
export function MotionProvider({ children }: MotionProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
