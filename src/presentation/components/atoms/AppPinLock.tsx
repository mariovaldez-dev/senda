'use client';

import { useState } from 'react';
import { SendaLogo } from '@/presentation/components/atoms/SendaLogo';

const PIN_STORAGE_KEY = 'senda_pin_hash';

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`senda:${pin}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hasStoredPin(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return Boolean(window.localStorage.getItem(PIN_STORAGE_KEY));
}

export async function saveStoredPin(pin: string): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }
  const hashed = await hashPin(pin);
  window.localStorage.setItem(PIN_STORAGE_KEY, hashed);
}

export function clearStoredPin(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.removeItem(PIN_STORAGE_KEY);
}

interface AppPinLockProps {
  readonly onUnlocked: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Full-screen iOS-style 4-digit privacy PIN lock screen.
 */
export function AppPinLock({ onUnlocked }: AppPinLockProps) {
  const [digits, setDigits] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleDigit = async (digit: string) => {
    if (digits.length >= 4) {
      return;
    }
    const next = `${digits}${digit}`;
    setDigits(next);
    setErrorText(null);

    if (next.length === 4) {
      const stored = window.localStorage.getItem(PIN_STORAGE_KEY);
      const candidate = await hashPin(next);
      if (stored && candidate === stored) {
        onUnlocked();
      } else {
        setErrorText('PIN incorrecto');
        window.setTimeout(() => setDigits(''), 350);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black px-6 text-white">
      <div className="flex w-full max-w-[300px] flex-col items-center gap-7">
        <SendaLogo size={24} />

        <div className="space-y-1 text-center">
          <h2 className="text-lg font-semibold tracking-tight">
            Ingresa tu PIN
          </h2>
          <p className="text-xs text-white/55">
            Protege su espacio privado en Senda
          </p>
        </div>

        <div className="flex items-center gap-4">
          {[0, 1, 2, 3].map((slot) => (
            <span
              key={slot}
              className={`h-3.5 w-3.5 rounded-full border transition-all ${
                digits.length > slot
                  ? 'scale-110 border-[#F2A388] bg-[#F2A388]'
                  : 'border-white/30 bg-transparent'
              }`}
            />
          ))}
        </div>

        {errorText && (
          <p className="text-xs font-medium text-rose-400">{errorText}</p>
        )}

        <div className="grid w-full grid-cols-3 gap-3.5 pt-2">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => void handleDigit(digit)}
              className="flex h-16 items-center justify-center rounded-full bg-white/[0.08] text-xl font-semibold text-white transition-transform active:scale-90 active:bg-white/20"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => void handleDigit('0')}
            className="flex h-16 items-center justify-center rounded-full bg-white/[0.08] text-xl font-semibold text-white transition-transform active:scale-90 active:bg-white/20"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setDigits((prev) => prev.slice(0, -1));
              setErrorText(null);
            }}
            aria-label="Borrar dígito"
            className="flex h-16 items-center justify-center rounded-full text-sm font-medium text-white/70 active:scale-90"
          >
            Borrar
          </button>
        </div>
      </div>
    </div>
  );
}
