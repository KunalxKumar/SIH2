'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { Download, X, Share, PlusSquare, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    deferredPwaPrompt?: BeforeInstallPromptEvent | null;
    weatherGptInstallPwa?: () => Promise<boolean>;
  }
}

const emptySubscribe = () => () => {};

export const PWARegistration: React.FC = () => {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [, setCanInstall] = useState(false);
  const [isOffline, setIsOffline] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !navigator.onLine;
  });
  const [isStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
    );
  });
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      return sessionStorage.getItem('weathergpt_mobile_pwa_dismissed') === 'true';
    } catch {
      return true;
    }
  });
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [isIos] = useState(() => {
    if (typeof window === 'undefined') return false;
    return /iPhone|iPad|iPod/i.test(navigator.userAgent);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Service Worker Registration (Production, preview & local)
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('[PWA] Service Worker registered with scope:', registration.scope);
          })
          .catch((err) => {
            console.warn('[PWA] Service Worker registration notice:', err);
          });
      });
    }

    // 2. Capture install prompt (Chromium / Android)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      window.deferredPwaPrompt = e as BeforeInstallPromptEvent;
      setCanInstall(true);
      window.dispatchEvent(new CustomEvent('pwa-can-install', { detail: true }));
    };

    window.weatherGptInstallPwa = async () => {
      const promptEvent = window.deferredPwaPrompt;
      if (!promptEvent) {
        if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
          setShowIosPrompt(true);
          return false;
        }
        toast.info('WeatherGPT is already installed or your browser does not support installation.');
        return false;
      }
      promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      window.deferredPwaPrompt = null;
      setCanInstall(false);
      window.dispatchEvent(new CustomEvent('pwa-can-install', { detail: false }));
      if (outcome === 'accepted') {
        toast.success('WeatherGPT installed to home screen successfully!');
        setBannerDismissed(true);
        sessionStorage.setItem('weathergpt_mobile_pwa_dismissed', 'true');
        return true;
      }
      return false;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // 3. Online/Offline Network Monitoring
    const handleOnline = () => {
      setIsOffline(false);
      toast.success('Connection restored — live satellite telemetry active.');
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.warning('Network disconnected — offline disaster response mode active.', {
        duration: 5000,
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem('weathergpt_mobile_pwa_dismissed', 'true');
    } catch {}
  };

  const handleInstallClick = () => {
    if (isIos) {
      setShowIosPrompt(true);
    } else if (window.weatherGptInstallPwa) {
      window.weatherGptInstallPwa();
    }
  };

  if (!mounted) return null;

  return (
    <>
      {/* MOBILE PWA INSTALL BANNER (Strictly hidden on desktop via CSS) */}
      {!isStandalone && !bannerDismissed && (
        <aside className="mobile-pwa-banner" aria-label="Install WeatherGPT App">
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #0284c7, #06b6d4)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(6, 182, 212, 0.4)',
            }}
          >
            <Download size={18} color="#ffffff" />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block', fontSize: '0.84rem', color: '#ffffff', fontWeight: 700 }}>
              WeatherGPT App
            </strong>
            <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
              Offline mountain radar & instant emergency alerts
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={handleInstallClick}
              style={{
                background: 'var(--primary)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(2, 132, 199, 0.4)',
                whiteSpace: 'nowrap',
              }}
            >
              Install
            </button>

            <button
              type="button"
              onClick={handleDismissBanner}
              aria-label="Dismiss install prompt"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '4px',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </aside>
      )}

      {/* iOS SAFARI INSTALLATION GUIDANCE SHEET */}
      {showIosPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setShowIosPrompt(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '440px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
              marginBottom: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: '0.94rem', color: 'var(--text)' }}>Install WeatherGPT on iPhone</b>
              <button
                type="button"
                onClick={() => setShowIosPrompt(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '0.80rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <li style={{ marginBottom: '6px' }}>
                Tap the <Share size={14} style={{ display: 'inline', verticalAlign: 'middle', margin: '0 2px' }} /> <strong>Share</strong> button in Safari&apos;s toolbar.
              </li>
              <li style={{ marginBottom: '6px' }}>
                Scroll down and tap <PlusSquare size={14} style={{ display: 'inline', verticalAlign: 'middle', margin: '0 2px' }} /> <strong>Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong>Add</strong> in the top right corner to install as a full-screen app.
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosPrompt(false)}
              style={{
                marginTop: '6px',
                background: 'var(--primary)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* OFFLINE RESILIENCE PILL */}
      {isOffline && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '76px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            background: 'rgba(239, 68, 68, 0.95)',
            color: '#ffffff',
            backdropFilter: 'blur(8px)',
            padding: '7px 16px',
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)',
            whiteSpace: 'nowrap',
          }}
        >
          <WifiOff size={14} />
          OFFLINE MODE · Serving cached mountain telemetry
        </div>
      )}
    </>
  );
};
