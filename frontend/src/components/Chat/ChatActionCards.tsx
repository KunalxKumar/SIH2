'use client';

import React from 'react';
import { ActionCard } from '@/lib/types';
import { Map, AlertTriangle, ArrowRight, ExternalLink, Route, Bell, ShieldCheck } from 'lucide-react';

interface ChatActionCardsProps {
  cards?: ActionCard[];
  onNavigate: (screen: string, params?: Record<string, unknown>) => void;
}

export const ChatActionCards: React.FC<ChatActionCardsProps> = ({
  cards,
  onNavigate,
}) => {
  if (!cards || cards.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }}>
      {cards.map((card, idx) => {
        // 1. SPATIAL RISK MAP LINK
        if (card.card_type === 'map_link') {
          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(6, 95, 70, 0.22))',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: 'rgba(16, 185, 129, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Map size={18} color="#34d399" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#ffffff' }}>
                    {card.title || '🗺️ Spatial Risk Map'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#a7f3d0' }}>
                    {card.description || '13 District Spatial Polygons with real-time hazard severity shading.'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('risk', { type: 'all' })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 0 12px rgba(16, 185, 129, 0.4)',
                  transition: 'transform 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <span>{card.action_label || 'Open GIS Map'}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          );
        }

        // 2. DETERMINISTIC RISK ASSESSMENT
        if (card.card_type === 'risk') {
          const probPct = Math.round((card.content?.probability ?? 0.2) * 100);
          const hazard = card.content?.hazard_type || 'hazard';
          const district = card.content?.district;
          const isElevated = probPct >= 50;

          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: isElevated
                  ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.14), rgba(153, 27, 27, 0.24))'
                  : 'linear-gradient(135deg, rgba(245, 158, 11, 0.14), rgba(146, 64, 14, 0.2))',
                border: isElevated ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} color={isElevated ? '#f87171' : '#fbbf24'} />
                  <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#ffffff' }}>
                    {card.title || `⚠️ ${hazard.toUpperCase()} Assessment`}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    color: isElevated ? '#fca5a5' : '#fde68a',
                    background: isElevated ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  {probPct}% Probability
                </span>
              </div>

              <p style={{ fontSize: '0.8rem', color: isElevated ? '#fecaca' : '#fef3c7', marginBottom: '10px', lineHeight: 1.45 }}>
                {card.content?.advisory || card.description || 'Elevated natural hazard risk detected. Exercise vigilance on slopes.'}
              </p>

              <button
                type="button"
                onClick={() =>
                  onNavigate('risk', {
                    type: 'district',
                    name: district,
                    district: district,
                    hazard: hazard,
                  })
                }
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: isElevated ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)',
                  color: '#ffffff',
                  border: isElevated ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid rgba(245, 158, 11, 0.4)',
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  width: 'fit-content',
                  transition: 'background 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = isElevated ? 'rgba(239, 68, 68, 0.4)' : 'rgba(245, 158, 11, 0.4)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = isElevated ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)')}
              >
                <span>{card.action_label || (district ? `Inspect ${district} on GIS Map` : 'Inspect on GIS Map')}</span>
                <ExternalLink size={13} />
              </button>
            </div>
          );
        }

        // 3. SAFEROUTE AI TRANSIT CORRIDOR CARD
        if (card.card_type === 'corridor_safety') {
          const corridorId = card.content?.corridor_id || 'badrinath_nh58';
          const safety = card.content?.overall_safety || 'Operational';
          const windowText = card.content?.recommended_departure_window || 'Check live updates';

          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.14), rgba(30, 58, 138, 0.25))',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Route size={16} color="#38bdf8" />
                  <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#ffffff' }}>
                    {card.title || '🛣️ SafeRoute AI Transit Corridor'}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: '#bae6fd',
                    background: 'rgba(2, 132, 199, 0.25)',
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  {safety}
                </span>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '8px' }}>
                <strong>Recommended Window:</strong> {windowText}
              </div>

              <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '10px', lineHeight: 1.4 }}>
                {card.description || 'Segment-by-segment telemetry evaluation active with SDRF relief shelter checkpoints.'}
              </p>

              <button
                type="button"
                onClick={() =>
                  onNavigate('risk', {
                    type: 'corridor',
                    corridor_id: corridorId,
                  })
                }
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 0 12px rgba(2, 132, 199, 0.35)',
                }}
              >
                <span>{card.action_label || 'Inspect Corridor on GIS Map'}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          );
        }

        // 4. CONTEXTUAL ADVISORY CARD
        if (card.card_type === 'advisory') {
          const bullets = Array.isArray(card.content?.bullets) ? card.content.bullets : [];
          const profile = card.content?.profile || 'Citizen';

          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(67, 56, 202, 0.2))',
                border: '1px solid rgba(129, 140, 248, 0.35)',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <ShieldCheck size={16} color="#818cf8" />
                <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#ffffff' }}>
                  {card.title || `📋 Contextual Advisory (${profile})`}
                </span>
              </div>

              {bullets.length > 0 ? (
                <ul style={{ margin: '6px 0 10px 18px', padding: 0, fontSize: '0.78rem', color: '#e0e7ff', lineHeight: 1.5 }}>
                  {bullets.map((b: string, bIdx: number) => (
                    <li key={bIdx} style={{ marginBottom: '4px' }}>{b}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: '0.8rem', color: '#e0e7ff', marginBottom: '10px', lineHeight: 1.4 }}>
                  {card.content?.advisory || card.description}
                </p>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => onNavigate('alerts', card.content)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'rgba(99, 102, 241, 0.25)',
                    color: '#ffffff',
                    border: '1px solid rgba(129, 140, 248, 0.4)',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <span>View All Alerts</span>
                  <ArrowRight size={13} />
                </button>

                {profile.toLowerCase().includes('farmer') && (
                  <button
                    type="button"
                    onClick={() => onNavigate('agriculture', card.content)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'rgba(16, 185, 129, 0.2)',
                      color: '#6ee7b7',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      borderRadius: '8px',
                      padding: '6px 12px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <span>Crop Advisory</span>
                    <ExternalLink size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        }

        // 5. OFFICIAL IMD WARNING ALERT CARD
        if (card.card_type === 'alert') {
          const alertLevel = card.content?.warning_level || 'Official Bulletin';
          const isHigh = alertLevel.toLowerCase().includes('red') || alertLevel.toLowerCase().includes('orange');

          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '12px 14px',
                background: isHigh
                  ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.14), rgba(153, 27, 27, 0.25))'
                  : 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(146, 64, 14, 0.2))',
                border: isHigh ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bell size={16} color={isHigh ? '#f87171' : '#fbbf24'} />
                  <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#ffffff' }}>
                    {card.title || `📢 IMD Alert: ${alertLevel}`}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: isHigh ? '#fca5a5' : '#fde68a',
                    background: isHigh ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)',
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  {alertLevel}
                </span>
              </div>

              <p style={{ fontSize: '0.8rem', color: '#e2e8f0', marginBottom: '10px', lineHeight: 1.45 }}>
                {card.content?.hazard_summary || card.content?.bulletin || card.description || 'Active official meteorological alert issued by IMD.'}
              </p>

              <button
                type="button"
                onClick={() => onNavigate('alerts', card.content)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: isHigh ? '#dc2626' : '#d97706',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>{card.action_label || 'Inspect Official Alerts'}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};
