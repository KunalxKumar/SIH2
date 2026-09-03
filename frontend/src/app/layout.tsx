import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WeatherGPT — Himalayan Decision Intelligence & Disaster Platform',
  description: 'AI-orchestrated meteorological risk platform for Uttarakhand with deterministic hazard scoring, multilingual voice onboarding, and GIS spatial risk visualization.',
  keywords: ['weather', 'disaster management', 'Uttarakhand', 'flood risk', 'landslide warning', 'AI agent', 'WeatherGPT'],
  authors: [{ name: 'WeatherGPT Team' }],
};

export const viewport: Viewport = {
  themeColor: '#07090e',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
      </head>
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
