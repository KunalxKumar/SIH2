import React, { useState, useEffect } from 'react';
import { UserProfile, RiskAssessment } from '@/lib/types';
import { Shield, Sprout, Building2, CheckCircle, AlertCircle } from 'lucide-react';
import { fetchContextualAdvisory } from '@/lib/api';

interface ActiveAdvisoriesProps {
  userProfile: UserProfile;
  assessment: RiskAssessment | null;
  districtName: string;
  lat?: number;
  lon?: number;
}

export const ActiveAdvisories: React.FC<ActiveAdvisoriesProps> = ({
  userProfile,
  assessment,
  districtName,
  lat = 30.3165,
  lon = 78.0322,
}) => {
  const isCritical = assessment?.severity === 'critical' || assessment?.severity === 'warning';
  const [dynamicBullets, setDynamicBullets] = useState<string[]>([]);
  const [isLoadingBullets, setIsLoadingBullets] = useState<boolean>(false);

  // Fetch contextual recommendations dynamically from backend LLM / risk engine
  useEffect(() => {
    let isCurrent = true;
    async function loadBullets() {
      setIsLoadingBullets(true);
      try {
        const hazard = assessment?.hazard_type || 'flood';
        const advData = await fetchContextualAdvisory(lat, lon, hazard, userProfile);
        if (isCurrent && advData.bullets && advData.bullets.length > 0) {
          setDynamicBullets(advData.bullets);
        }
      } catch (e) {
        console.warn('Could not load dynamic bullets:', e);
      } finally {
        if (isCurrent) setIsLoadingBullets(false);
      }
    }

    loadBullets();
    return () => {
      isCurrent = false;
    };
  }, [districtName, userProfile, lat, lon, assessment?.hazard_type]);

  const getProfileHeader = () => {
    switch (userProfile) {
      case 'farmer':
        return {
          title: 'Agricultural & Terrace Farming Advisory',
          icon: <Sprout size={18} color="#10b981" />,
          subtitle: `Contextual advice tailored for ${districtName} hillside crops & terrain`,
        };
      case 'authority':
        return {
          title: 'Disaster Management (SDRF / District Authority) SOP',
          icon: <Building2 size={18} color="#f59e0b" />,
          subtitle: `Incident Command Protocol for ${districtName} Emergency Operations`,
        };
      case 'general':
      default:
        return {
          title: 'Public Safety & Travel Guidance',
          icon: <Shield size={18} color="var(--accent-cyan)" />,
          subtitle: `Community advisory for residents and pilgrims in ${districtName}`,
        };
    }
  };

  const header = getProfileHeader();

  // Extract live parameters if present
  const rainParam = assessment?.parameters_used?.find((p) => p.name.includes('precipitation'));
  const soilParam = assessment?.parameters_used?.find((p) => p.name.includes('soil'));

  return (
    <div style={{ marginTop: '20px' }}>
      <div className="glass-panel" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {header.icon}
            </div>
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff' }}>{header.title}</h4>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{header.subtitle}</div>
            </div>
          </div>

          <span
            style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '999px',
              background: isCritical ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              color: isCritical ? '#f87171' : '#34d399',
              border: `1px solid ${isCritical ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
            }}
          >
            {userProfile.toUpperCase()} VIEW
          </span>
        </div>

        {/* Official IMD Real-Time Warning Banner */}
        {assessment?.imd_alert_level && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'rgba(249, 115, 22, 0.12)',
              border: '1px solid rgba(249, 115, 22, 0.35)',
              fontSize: '0.78rem',
              color: '#fdba74',
            }}
          >
            <span style={{ fontWeight: 800, textTransform: 'uppercase' }}>📢 IMD Live:</span>
            <span>{assessment.imd_alert_level} {assessment.imd_warning ? `• ${assessment.imd_warning}` : ''}</span>
          </div>
        )}

        {/* Live Deterministic Telemetry strip */}
        {assessment && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              marginBottom: '14px',
              padding: '10px 12px',
              background: 'rgba(0, 0, 0, 0.25)',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ color: 'var(--text-secondary)' }}>
              Engine Probability:{' '}
              <strong style={{ color: isCritical ? '#f87171' : '#34d399' }}>
                {Math.round((assessment.probability || 0) * 100)}%
              </strong>{' '}
              ({assessment.confidence?.replace('_', ' ')})
            </div>
            {rainParam && (
              <div style={{ color: 'var(--text-secondary)' }}>
                • 24h Rain: <strong style={{ color: '#38bdf8' }}>{rainParam.value} {rainParam.unit}</strong>
              </div>
            )}
            {soilParam && (
              <div style={{ color: 'var(--text-secondary)' }}>
                • Soil Moisture: <strong style={{ color: '#fbbf24' }}>{soilParam.value} {soilParam.unit}</strong>
              </div>
            )}
          </div>
        )}

        {/* Live Contextual Advisory Text */}
        {assessment?.advisory && (
          <div
            style={{
              marginBottom: '14px',
              padding: '10px 12px',
              background: isCritical ? 'rgba(239, 68, 68, 0.1)' : 'rgba(56, 189, 248, 0.08)',
              borderRadius: '8px',
              borderLeft: `3px solid ${isCritical ? '#f87171' : 'var(--accent-cyan)'}`,
              fontSize: '0.85rem',
              color: '#ffffff',
              lineHeight: 1.5,
            }}
          >
            <strong>Contextual Advisory:</strong> {assessment.advisory}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {isLoadingBullets && dynamicBullets.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '6px 0' }}>
              Synthesizing contextual recommendations for {districtName}...
            </div>
          ) : (
            dynamicBullets.map((bullet, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <div style={{ marginTop: '3px' }}>
                  {isCritical ? <AlertCircle size={14} color="#f87171" /> : <CheckCircle size={14} color="#34d399" />}
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{bullet}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
