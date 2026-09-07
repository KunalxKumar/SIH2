'use client';

import React from 'react';
import { MessageSquare, Map, Flame, Mic, Zap, Route } from 'lucide-react';
import { getTranslation } from '@/lib/translations';

interface QuickActionsProps {
  onOpenChat: (initialPrompt?: string) => void;
  onOpenMap: () => void;
  onSimulateSurge: () => void;
  isSimulating: boolean;
  onOpenVoice: () => void;
  currentLanguage?: string;
  districtName?: string;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  onOpenChat,
  onOpenMap,
  onSimulateSurge,
  isSimulating,
  onOpenVoice,
  currentLanguage = 'en',
  districtName = 'Chamoli',
}) => {
  const t = getTranslation(currentLanguage);

  return (
    <div style={{ marginTop: '20px' }}>
      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Zap size={15} color="var(--accent-cyan)" />
        <span>{t.quick_actions}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '10px' }}>
        <button
          onClick={() => onOpenChat(currentLanguage === 'hi' ? `${districtName} में मौसम और आपदा का क्या खतरा है?` : `What is the current meteorological risk in ${districtName}?`)}
          className="glass-card-interactive"
          style={{
            padding: '14px 12px',
            textAlign: 'left',
            color: 'inherit',
          }}
        >
          <div style={{ color: 'var(--accent-cyan)', marginBottom: '8px' }}>
            <MessageSquare size={20} />
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{t.ask_weathergpt}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t.ask_sub}</div>
        </button>

        <button
          onClick={() => onOpenChat(currentLanguage === 'hi' ? `क्या ${districtName} तक की सड़क और राजमार्ग सुरक्षित है?` : `Is the highway corridor to ${districtName} safe for transit today?`)}
          className="glass-card-interactive"
          style={{
            padding: '14px 12px',
            textAlign: 'left',
            color: 'inherit',
          }}
        >
          <div style={{ color: '#38bdf8', marginBottom: '8px' }}>
            <Route size={20} />
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>SafeRoute AI</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>Corridor clearance</div>
        </button>

        <button
          onClick={onOpenMap}
          className="glass-card-interactive"
          style={{
            padding: '14px 12px',
            textAlign: 'left',
            color: 'inherit',
          }}
        >
          <div style={{ color: '#34d399', marginBottom: '8px' }}>
            <Map size={20} />
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{t.spatial_map}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t.spatial_sub}</div>
        </button>

        <button
          onClick={onSimulateSurge}
          className="glass-card-interactive"
          style={{
            padding: '14px 12px',
            textAlign: 'left',
            color: 'inherit',
            background: isSimulating ? 'rgba(239, 68, 68, 0.15)' : undefined,
            border: isSimulating ? '1px solid rgba(239, 68, 68, 0.5)' : undefined,
          }}
        >
          <div style={{ color: isSimulating ? '#ef4444' : '#f59e0b', marginBottom: '8px' }}>
            <Flame size={20} />
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>
            {isSimulating ? 'Reset Simulation' : t.surge_title}
          </div>
          <div style={{ fontSize: '0.7rem', color: isSimulating ? '#fca5a5' : 'var(--text-muted)', marginTop: '2px' }}>
            {isSimulating ? 'Live Simulated Surge' : t.surge_sub}
          </div>
        </button>

        <button
          onClick={onOpenVoice}
          className="glass-card-interactive"
          style={{
            padding: '14px 12px',
            textAlign: 'left',
            color: 'inherit',
          }}
        >
          <div style={{ color: '#a78bfa', marginBottom: '8px' }}>
            <Mic size={20} />
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{t.voice_onboard}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t.voice_sub}</div>
        </button>
      </div>
    </div>
  );
};
