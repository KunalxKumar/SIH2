import React, { useState, useEffect, useMemo } from 'react';
import { AlertTriangle, Bell, PhoneCall, Radio, WifiOff, CheckCircle2, ShieldAlert } from 'lucide-react';
import { fetchImdWarnings } from '@/lib/api';
import { ImdWarningItem } from '@/lib/types';

interface AlertsViewProps {
  isSimulating: boolean;
  onOpenMap: () => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({ isSimulating, onOpenMap }) => {
  const [imdWarnings, setImdWarnings] = useState<Record<string, ImdWarningItem>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadWarnings() {
      try {
        const warnings = await fetchImdWarnings();
        setImdWarnings(warnings);
      } catch (err) {
        console.warn('Failed to load IMD warnings:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadWarnings();
  }, []);

  const warningList = useMemo(() => {
    const seen = new Set<string>();
    const list: ImdWarningItem[] = [];
    for (const item of Object.values(imdWarnings)) {
      if (!item || !item.district) continue;
      // Deduplicate by district + imd_id (or lowercase district if no imd_id)
      const uniqueSig = item.imd_id
        ? `${item.district.trim().toLowerCase()}_${item.imd_id}`
        : item.district.trim().toLowerCase();
      if (!seen.has(uniqueSig)) {
        seen.add(uniqueSig);
        list.push(item);
      }
    }
    return list;
  }, [imdWarnings]);

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px 16px 80px 16px' }}>
      {/* Title */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Bell size={20} color="#f43f5e" />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffffff' }}>Emergency Bulletins & Live IMD Alerts</h2>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Direct telemetry feed from the India Meteorological Department (IMD) & Uttarakhand SDMA.
        </p>
      </div>

      {/* Real-Time IMD Warning Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
        {isSimulating && (
          <div
            className="pulse-critical"
            style={{
              padding: '18px',
              borderRadius: '14px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #ef4444',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} color="#ef4444" />
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#ffffff' }}>
                  CRITICAL: SIMULATED CLOUDBURST DISCHARGE
                </span>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#f87171' }}>
                SIMULATION ACTIVE
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.5, marginBottom: '10px' }}>
              Extreme localized rainfall surge simulated across Chamoli & Rudraprayag watersheds. River discharge models exceeding danger thresholds.
            </p>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Target: Chamoli, Rudraprayag, Uttarkashi • Tap &apos;Simulate Surge&apos; on Home to toggle.
            </div>
          </div>
        )}

        {warningList.length > 0 ? (
          warningList.map((item, idx) => {
            const isOrange = item.color_hex?.toUpperCase() === '#FFA500';
            const isRed = item.color_hex?.toUpperCase() === '#FF0000';
            const borderCol = isRed ? '#ef4444' : isOrange ? '#f97316' : '#eab308';
            const bgCol = isRed
              ? 'rgba(239, 68, 68, 0.12)'
              : isOrange
              ? 'rgba(249, 115, 22, 0.12)'
              : 'rgba(234, 179, 8, 0.08)';

            const itemKey = `${item.district}-${item.imd_id || ''}-${idx}`;

            return (
              <div
                key={itemKey}
                className="glass-panel"
                style={{
                  padding: '16px',
                  borderRadius: '14px',
                  background: bgCol,
                  border: `1px solid ${borderCol}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertTriangle size={17} color={borderCol} />
                    <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#ffffff' }}>
                      {item.district.toUpperCase()} — {item.warning_level}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: borderCol }}>
                    OFFICIAL IMD
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#f1f5f9', lineHeight: 1.5, marginBottom: '8px' }}>
                  {item.hazard_summary || item.bulletin}
                </p>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Source: <strong>{item.source}</strong> (Station #{item.imd_id})
                </div>
              </div>
            );
          })
        ) : (
          <div className="glass-panel" style={{ padding: '18px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            {isLoading ? 'Fetching real-time warnings from IMD website...' : 'All Uttarakhand districts currently report normal baseline conditions with green alerts.'}
          </div>
        )}
      </div>

      {/* Offline & Low-Connectivity Capabilities */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <WifiOff size={18} color="var(--accent-cyan)" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff' }}>Low / No-Connectivity Redundancy</h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          <div className="glass-panel" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', color: '#38bdf8', fontWeight: 700, fontSize: '0.85rem' }}>
              <Radio size={16} />
              <span>All India Radio & HAM Mesh</span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Disaster alerts broadcast every 15 minutes on AIR Almora (102.8 MHz) & AIR Dehradun (100.5 MHz).
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', color: '#10b981', fontWeight: 700, fontSize: '0.85rem' }}>
              <PhoneCall size={16} />
              <span>Emergency Toll-Free Lines</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <div>State EOC: <strong style={{ color: '#ffffff' }}>1070</strong></div>
              <div>District EOC: <strong style={{ color: '#ffffff' }}>1077</strong></div>
              <div>National ERSS: <strong style={{ color: '#ffffff' }}>112</strong></div>
            </div>
          </div>
        </div>
      </div>

      {/* Offline Survival Grab-Bag Checklist */}
      <div className="glass-panel" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#ffffff', marginBottom: '12px' }}>
          Himalayan Flash Flood & Landslide Preparedness Checklist
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[
            'Store at least 3 liters of potable drinking water per person and chlorine purification tablets.',
            'Keep high-power LED torch, extra batteries, and portable power bank charged.',
            'Keep essential personal medications, copies of Aadhaar/ID cards in a waterproof ziplock.',
            'Identify nearest high-ground community shelter or designated relief camp on your route.',
          ].map((item, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <CheckCircle2 size={16} color="#34d399" style={{ marginTop: '2px', flexShrink: 0 }} />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
