'use client';

import React from 'react';
import { Home, MessageSquareText, Map, Bell, Sparkles } from 'lucide-react';
import { getTranslation } from '@/lib/translations';

export type ActiveTab = 'home' | 'chat' | 'map' | 'alerts';

interface BottomNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  activeAlertCount?: number;
  currentLanguage?: string;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  activeAlertCount = 2,
  currentLanguage = 'en',
}) => {
  const t = getTranslation(currentLanguage);

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'home', label: t.nav_overview, icon: <Home size={20} /> },
    { id: 'chat', label: t.nav_weathergpt, icon: <MessageSquareText size={20} /> },
    { id: 'map', label: t.nav_risk_map, icon: <Map size={20} /> },
    { id: 'alerts', label: t.nav_alerts, icon: <Bell size={20} />, badge: activeAlertCount },
  ];

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'rgba(7, 9, 14, 0.92)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop: '1px solid var(--border-subtle)',
        padding: '8px 16px 12px 16px',
      }}
    >
      <div
        style={{
          maxWidth: '600px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                background: isActive ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
                border: 'none',
                borderRadius: '12px',
                padding: '6px 16px',
                color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ position: 'relative' }}>
                {tab.icon}
                {tab.badge && tab.badge > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-8px',
                      background: 'var(--accent-rose)',
                      color: '#ffffff',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 8px rgba(244, 63, 94, 0.6)',
                    }}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: isActive ? 700 : 500 }}>
                {tab.label}
              </span>
              {isActive && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '0px',
                    width: '16px',
                    height: '2px',
                    background: 'var(--accent-cyan)',
                    borderRadius: '2px',
                    boxShadow: '0 0 8px var(--accent-cyan)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
