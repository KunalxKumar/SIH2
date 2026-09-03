'use client';

import React from 'react';
import { RiskAssessment } from '@/lib/types';
import { SEVERITY_COLORS } from '@/lib/constants';
import { AlertTriangle, ShieldAlert, ChevronRight, Activity } from 'lucide-react';

interface RiskBannerProps {
  assessment: RiskAssessment | null;
  onOpenMap: () => void;
  districtName: string;
}

export const RiskBanner: React.FC<RiskBannerProps> = ({
  assessment,
  onOpenMap,
  districtName,
}) => {
  if (!assessment) return null;

  const sevConfig = SEVERITY_COLORS[assessment.severity] || SEVERITY_COLORS.info;
  const probPct = Math.round(assessment.probability * 100);
  const isElevated = assessment.severity === 'warning' || assessment.severity === 'critical';

  return (
    <div
      className={isElevated ? 'pulse-critical' : 'glass-panel'}
      style={{
        marginTop: '16px',
        padding: '20px',
        borderRadius: 'var(--radius-md)',
        background: sevConfig.bg,
        border: `1px solid ${sevConfig.border}`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top row: Alert Badge + Confidence */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: sevConfig.dot,
              boxShadow: `0 0 10px ${sevConfig.dot}`,
            }}
          />
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: sevConfig.text, letterSpacing: '0.05em' }}>
            {sevConfig.label}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          <Activity size={13} color="var(--accent-cyan)" />
          <span>Confidence: <strong style={{ color: 'var(--text-primary)' }}>{assessment.confidence.toUpperCase()}</strong></span>
        </div>
      </div>

      {/* Hazard Title & Probability Bar */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '8px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isElevated ? <AlertTriangle size={20} color={sevConfig.text} /> : <ShieldAlert size={20} color={sevConfig.text} />}
          <span>{assessment.hazard_type.toUpperCase()} HAZARD PROBABILITY</span>
        </h3>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, color: sevConfig.text }}>
          {probPct}%
        </span>
      </div>

      {/* Probability Progress Bar */}
      <div
        style={{
          width: '100%',
          height: '6px',
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '999px',
          overflow: 'hidden',
          marginBottom: '14px',
        }}
      >
        <div
          style={{
            width: `${Math.max(8, probPct)}%`,
            height: '100%',
            background: sevConfig.text,
            boxShadow: `0 0 12px ${sevConfig.text}`,
            borderRadius: '999px',
            transition: 'width 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>

      {/* Actionable Advisory */}
      <p style={{ fontSize: '0.85rem', color: '#f1f5f9', lineHeight: 1.5, marginBottom: '14px' }}>
        {assessment.advisory}
      </p>

      {/* Parameters Trigger / Open Map */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {assessment.parameters_used.slice(0, 2).map((p, idx) => (
            <span
              key={idx}
              style={{
                fontSize: '0.7rem',
                background: 'rgba(0, 0, 0, 0.35)',
                padding: '3px 8px',
                borderRadius: '6px',
                color: 'var(--text-secondary)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              {p.name.replace('_', ' ')}: <strong>{p.value} {p.unit}</strong>
            </span>
          ))}
        </div>

        <button
          onClick={onOpenMap}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'transparent',
            border: 'none',
            color: sevConfig.text,
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <span>Inspect Zone</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};
