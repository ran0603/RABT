import type { Metadata, Viewport } from 'next';
import './globals.css';
import './transitions.css';
import { ServiceWorkerRegister } from '../components/ServiceWorkerRegister';
import { PWAInstallPrompt } from '../components/PWAInstallPrompt';

export const viewport: Viewport = {
  themeColor: '#1F3C88',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Rabt | رَبْط — Keep your hifz firm',
  description: 'A calm place to track what you have memorized and what needs revising today.',
  applicationName: 'RABT',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'RABT',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-paper text-ink antialiased selection:bg-teal-light selection:text-teal-forest">
        <ServiceWorkerRegister />
        {children}
        <PWAInstallPrompt />
      </body>
    </html>
  );
}
