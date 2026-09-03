'use client';

import React from 'react';
import { ActionCard } from '@/lib/types';
import { Map, AlertTriangle, ArrowRight, ExternalLink } from 'lucide-react';

interface ChatActionCardsProps {
  cards?: ActionCard[];
  onNavigate: (screen: string, params?: any) => void;
}

export const ChatActionCards: React.FC<ChatActionCardsProps> = ({
  cards,
  onNavigate,
}) => {
  if (!cards || cards.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
      {cards.map((card, idx) => {
        if (card.card_type === 'map_link') {
          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(6, 95, 70, 0.2))',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    background: 'rgba(16, 185, 129, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Map size={18} color="#34d399" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#ffffff' }}>
                    {card.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#a7f3d0' }}>
                    {card.content?.zones ? `${card.content.zones} Uttarakhand Risk Zones Loaded` : 'Spatial GIS Polygon Layer'}
                  </div>
                </div>
              </div>

              <button
                onClick={() => onNavigate('map', card.content)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '7px 12px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 0 12px rgba(16, 185, 129, 0.4)',
                }}
              >
                <span>{card.action_label || 'Open Map'}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          );
        }

        if (card.card_type === 'risk') {
          const probPct = Math.round((card.content?.probability ?? 0.2) * 100);
          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(153, 27, 27, 0.2))',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} color="#f87171" />
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#ffffff' }}>
                    {card.title}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    color: '#fca5a5',
                  }}
                >
                  {probPct}% Probability
                </span>
              </div>

              <p style={{ fontSize: '0.8rem', color: '#fecaca', marginBottom: '10px', lineHeight: 1.4 }}>
                {card.content?.advisory || 'Elevated natural hazard risk detected. Exercise extreme caution in mountain slopes.'}
              </p>

              <button
                onClick={() => onNavigate('map', card.content)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(239, 68, 68, 0.25)',
                  color: '#ffffff',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  width: 'fit-content',
                }}
              >
                <span>{card.action_label || 'Inspect Geospatial Polygon'}</span>
                <ExternalLink size={13} />
              </button>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};
