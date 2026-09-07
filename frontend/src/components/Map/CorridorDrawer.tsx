'use client';

import React from 'react';
import { CorridorRiskAssessment } from '@/lib/types';
import {
  X,
  Navigation,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Phone,
  Mountain,
  Droplets,
  Building2,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';

interface CorridorDrawerProps {
  assessment: CorridorRiskAssessment | null;
  onClose: () => void;
  onAskAboutRoute: (routeName: string, status: string) => void;
}

export const CorridorDrawer: React.FC<CorridorDrawerProps> = ({
  assessment,
  onClose,
  onAskAboutRoute,
}) => {
  if (!assessment) return null;

  const isCritical = assessment.overall_safety.includes('Red') || assessment.critical_segments_count > 0;
  const isCaution = assessment.overall_safety.includes('Orange') || assessment.overall_safety.includes('Caution');

  const statusColor = isCritical ? '#ef4444' : isCaution ? '#f97316' : '#10b981';
  const statusBg = isCritical
    ? 'rgba(239, 68, 68, 0.15)'
    : isCaution
    ? 'rgba(249, 115, 22, 0.15)'
    : 'rgba(16, 185, 129, 0.15)';

  return (
    <div
      style={{
        position: 'absolute',
        top: '64px',
        right: '16px',
        bottom: '24px',
        width: '420px',
        maxWidth: 'calc(100vw - 32px)',
        zIndex: 1100,
        background: 'rgba(11, 17, 32, 0.96)',
        backdropFilter: 'blur(20px)',
        borderRadius: '20px',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(56, 189, 248, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Drawer Header */}
      <div
        style={{
          padding: '20px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span
              style={{
                background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                color: '#ffffff',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
              }}
            >
              {assessment.highway_code}
            </span>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              {assessment.total_distance_km} km Corridor
            </span>
            {assessment.simulated && (
              <span
                style={{
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#f87171',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                }}
              >
                SURGE SIM
              </span>
            )}
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.2 }}>
            {assessment.name}
          </h2>
          <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '4px' }}>
            {assessment.region}
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            color: '#94a3b8',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.16)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)')}
        >
          <X size={16} />
        </button>
      </div>

      {/* Scrollable Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Overall Status Banner */}
        <div
          style={{
            background: statusBg,
            border: `1px solid ${statusColor}40`,
            borderRadius: '14px',
            padding: '14px 16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color={statusColor} />
              <span style={{ fontSize: '0.88rem', fontWeight: 800, color: statusColor }}>
                {assessment.overall_safety}
              </span>
            </div>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#ffffff' }}>
              Score: {Math.round(assessment.composite_risk_score * 100)}%
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.78rem', color: '#e2e8f0' }}>
            <Clock size={14} style={{ marginTop: '2px', flexShrink: 0, color: '#38bdf8' }} />
            <span>{assessment.recommended_departure_window}</span>
          </div>
        </div>

        {/* Milestone Segments Timeline */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.04em' }}>
              SEGMENT CLEARANCE ({assessment.segments.length} MILESTONES)
            </h3>
            {assessment.critical_segments_count > 0 && (
              <span style={{ fontSize: '0.72rem', color: '#f87171', fontWeight: 700 }}>
                {assessment.critical_segments_count} critical blocks
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {assessment.segments.map((seg, idx) => {
              const segColor =
                seg.clearance_status === 'red'
                  ? '#ef4444'
                  : seg.clearance_status === 'orange'
                  ? '#f97316'
                  : seg.clearance_status === 'yellow'
                  ? '#eab308'
                  : '#10b981';

              return (
                <div
                  key={seg.segment_id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${segColor}30`,
                    borderLeft: `4px solid ${segColor}`,
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 700 }}>#{idx + 1}</span>
                      <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#ffffff' }}>
                        {seg.from_point} → {seg.to_point}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        color: segColor,
                        textTransform: 'uppercase',
                      }}
                    >
                      {seg.clearance_status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.72rem', color: '#cbd5e1' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Mountain size={12} color="#38bdf8" /> {seg.elevation_m}m
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Droplets size={12} color="#60a5fa" /> {seg.rainfall_24h_mm} mm/24h
                    </span>
                    {seg.river_discharge_m3s && (
                      <span style={{ color: '#38bdf8' }}>🌊 {seg.river_discharge_m3s} m³/s</span>
                    )}
                    {seg.shear_zone_nearby && (
                      <span style={{ color: '#fb923c', fontWeight: 700 }}>⚠️ Active Shear Zone</span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', lineHeight: 1.3 }}>
                    {seg.advisory}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Emergency Shelters & SDRF Camps */}
        {assessment.emergency_shelters && assessment.emergency_shelters.length > 0 && (
          <div>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.04em', marginBottom: '10px' }}>
              EMERGENCY SHELTERS & HIGH-GROUND REFUGES
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {assessment.emergency_shelters.map((sh, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'rgba(2, 132, 199, 0.08)',
                    border: '1px solid rgba(56, 189, 248, 0.2)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ffffff' }}>
                      {sh.name}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                      {sh.location} (KM {sh.km}) • Capacity: {sh.capacity} persons
                    </div>
                  </div>
                  {sh.phone && (
                    <a
                      href={`tel:${sh.phone}`}
                      style={{
                        background: 'rgba(56, 189, 248, 0.2)',
                        color: '#38bdf8',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Phone size={12} /> {sh.phone}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Drawer Footer / Action */}
      <div
        style={{
          padding: '16px 20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(11, 17, 32, 0.98)',
        }}
      >
        <button
          onClick={() => onAskAboutRoute(assessment.name, assessment.overall_safety)}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #0284c7, #2563eb)',
            border: 'none',
            color: '#ffffff',
            padding: '12px',
            borderRadius: '12px',
            fontSize: '0.85rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(2, 132, 199, 0.4)',
            transition: 'transform 0.15s, opacity 0.15s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.92')}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
        >
          <MessageSquare size={16} />
          Ask WeatherGPT About This Route
        </button>
      </div>
    </div>
  );
};
