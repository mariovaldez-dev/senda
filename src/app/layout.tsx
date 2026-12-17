import type { Metadata, Viewport } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { AppUpdateWatcher } from '@/presentation/components/atoms/AppUpdateWatcher';
import { MotionProvider } from '@/presentation/components/atoms/MotionProvider';
import { SendaSplashScreen } from '@/presentation/components/organisms/SendaSplashScreen';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Senda — Espacio de Pareja',
  description:
    'Notas diarias, preguntas en pareja, recuerdos, música dedicada y su historia juntos.',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Senda',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="es"
      data-aura="obsidian_violet"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans selection:bg-[var(--aura-accent)]/30">
        <MotionProvider>
          <AppUpdateWatcher />
          <SendaSplashScreen />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
