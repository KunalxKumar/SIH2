import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Inter, Archivo, IBM_Plex_Mono } from 'next/font/google';
import 'leaflet/dist/leaflet.css';
import '../styles/variables.css';
import '../styles/globals.css';
import '../styles/layout.css';
import '../styles/components.css';
import '../styles/responsive.css';
import { Toaster } from 'sonner';
import { PWARegistration } from '../components/PWA/PWARegistration';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

const archivo = Archivo({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-data',
});

export const metadata: Metadata = {
  title: 'WeatherGPT — Disaster Intelligence & Environmental Risk',
  description: 'AI-orchestrated meteorological risk platform with deterministic hazard scoring, multilingual voice onboarding, and GIS spatial risk visualization.',
  keywords: ['weather', 'disaster management', 'Uttarakhand', 'flood risk', 'landslide warning', 'AI agent', 'WeatherGPT', 'PWA'],
  authors: [{ name: 'WeatherGPT Team' }],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'WeatherGPT',
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#080808',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} ${archivo.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="WeatherGPT" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body>
        {children}
        <PWARegistration />
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
