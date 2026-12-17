'use client';

import { useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 30;

interface VoiceNoteRecorderProps {
  readonly onRecorded: (blob: Blob | null) => void;
}

/**
 * Compact 30-second voice note recorder using browser MediaRecorder.
 */
export function VoiceNoteRecorder({ onRecorded }: VoiceNoteRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setErrorMessage(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMessage('Tu navegador no soporta notas de voz.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          onRecorded(blob);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= MAX_SECONDS) {
            stopRecording();
            return MAX_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setErrorMessage('Permite el acceso al micrófono para grabar.');
    }
  };

  const clearRecording = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSeconds(0);
    onRecorded(null);
  };

  const formattedSeconds = `0:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2 w-2 rounded-full ${
              isRecording ? 'animate-pulse bg-rose-500' : 'bg-[var(--ink-muted)]'
            }`}
          />
          <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
            {isRecording
              ? `Grabando · ${formattedSeconds} / 0:30`
              : previewUrl
                ? `Audio listo (${formattedSeconds})`
                : 'Nota de voz opcional (máx. 30s)'}
          </span>
        </div>

        {!previewUrl ? (
          <button
            type="button"
            onClick={() =>
              isRecording ? stopRecording() : void startRecording()
            }
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-transform active:scale-95 ${
              isRecording
                ? 'bg-rose-500 text-white'
                : 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
            }`}
          >
            {isRecording ? 'Detener' : 'Grabar'}
          </button>
        ) : (
          <button
            type="button"
            onClick={clearRecording}
            className="text-[11px] font-medium text-rose-300 hover:text-rose-200"
          >
            Quitar
          </button>
        )}
      </div>

      {previewUrl && (
        <audio controls src={previewUrl} className="h-9 w-full" preload="none" />
      )}

      {errorMessage && (
        <p className="text-[11px] text-rose-400">{errorMessage}</p>
      )}
    </div>
  );
}

/**
 * Compact vector Play/Pause pill for saved voice notes.
 */
export function VoiceNotePlayer({ src }: { readonly src: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      await audio.play().catch(() => undefined);
      setIsPlaying(true);
    }
  };

  return (
    <div className="pt-1">
      <audio
        ref={audioRef}
        src={src}
        onEnded={() => setIsPlaying(false)}
        preload="none"
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void togglePlay();
        }}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md transition-transform active:scale-95"
      >
        {isPlaying ? (
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 4.5v15l12-7.5-12-7.5z" />
          </svg>
        )}
        <span>{isPlaying ? 'Pausar audio' : 'Escuchar nota de voz'}</span>
      </button>
    </div>
  );
}
