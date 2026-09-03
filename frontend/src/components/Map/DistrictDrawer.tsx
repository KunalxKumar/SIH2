'use client';

import React from 'react';
import { RiskMapFeature } from '@/lib/types';
import { SEVERITY_COLORS } from '@/lib/constants';
import { X, ShieldAlert, AlertTriangle, ArrowUpRight, Activity } from 'lucide-react';

interface DistrictDrawerProps {
  feature: RiskMapFeature | null;
  onClose: () => void;
  onAskAboutDistrict: (districtName: string, hazard: string) => void;
}

export const DistrictDrawer: React.FC<DistrictDrawerProps> = ({
  feature,
  onClose,
  onAskAboutDistrict,
}) => {
  if (!feature) return null;

  const props = feature.properties;
  const sevConfig = SEVERITY_COLORS[props.severity] || SEVERITY_COLORS.info;
  const probPct = Math.round(props.probability * 100);

  return (
    <div
      className="glass-panel"
      style={{
        position: 'absolute',
        bottom: '80px',
        left: '16px',
        right: '16px',
        maxWidth: '480px',
        margin: '0 auto',
        zIndex: 1000,
        background: 'rgba(11, 17, 32, 0.95)',
        backdropFilter: 'blur(20px)',
        border: `1px solid ${sevConfig.border}`,
        borderRadius: '20px',
        padding: '20px',
        boxShadow: `0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px ${sevConfig.glow}`,
        animation: 'slideUp 0.25s ease-out',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>{props.district}</h3>
            <span
              style={{
                fontSize: '0.65rem',
                fontWeight: 700,
                background: sevConfig.bg,
                color: sevConfig.text,
                border: `1px solid ${sevConfig.border}`,
                padding: '2px 8px',
                borderRadius: '999px',
              }}
            >
              {sevConfig.label}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Watershed Elevation: {props.elevation || 'Himalayan Ridge'} • Hazard: <strong>{props.hazard_type.toUpperCase()}</strong>
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            color: 'var(--text-muted)',
            borderRadius: '50%',
            width: '28px',
            height: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={15} />
        </button>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '12px',
            padding: '10px',
          }}
        >
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Event Probability</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: sevConfig.text }}>{probPct}%</div>
        </div>

        <div
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '12px',
            padding: '10px',
          }}
        >
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Confidence Metric</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff', textTransform: 'capitalize' }}>
            {props.confidence.replace('_', ' ')}
          </div>
        </div>
      </div>

      {/* Advisory Text */}
      <div
        style={{
          background: 'rgba(0, 0, 0, 0.3)',
          borderLeft: `3px solid ${sevConfig.text}`,
          borderRadius: '0 8px 8px 0',
          padding: '8px 12px',
          fontSize: '0.8rem',
          color: '#e2e8f0',
          lineHeight: 1.45,
          marginBottom: '16px',
        }}
      >
        {props.advisory}
      </div>

      {/* Action Button: Ask WeatherGPT about this district */}
      <button
        onClick={() => onAskAboutDistrict(props.district, props.hazard_type)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
          border: 'none',
          color: '#ffffff',
          padding: '10px 16px',
          borderRadius: '12px',
          fontWeight: 700,
          fontSize: '0.85rem',
          cursor: 'pointer',
          boxShadow: 'var(--glow-cyan)',
        }}
      >
        <span>Ask Agent Detailed Brief on {props.district}</span>
        <ArrowUpRight size={16} />
      </button>
    </div>
  );
};
