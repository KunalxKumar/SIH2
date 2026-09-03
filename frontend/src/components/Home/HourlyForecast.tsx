'use client';

import React from 'react';
import { HourlyForecastItem } from '@/lib/types';
import { CloudRain, Sun, Cloud, Clock } from 'lucide-react';

interface HourlyForecastProps {
  forecast: HourlyForecastItem[];
}

export const HourlyForecast: React.FC<HourlyForecastProps> = ({ forecast }) => {
  if (!forecast || forecast.length === 0) return null;

  const formatHour = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return isoString.slice(11, 16);
    }
  };

  return (
    <div style={{ marginTop: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
          <Clock size={15} color="var(--accent-cyan)" />
          <span>24-HOUR RADAR & PRECIPITATION HORIZON</span>
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Scroll horizontally →</span>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '12px',
          overflowX: 'auto',
          paddingBottom: '8px',
          scrollSnapType: 'x mandatory',
        }}
      >
        {forecast.slice(0, 16).map((item, idx) => {
          const hasRain = item.precipitation_probability_pct > 20 || item.precipitation_mm > 0;
          return (
            <div
              key={idx}
              className="glass-panel"
              style={{
                flex: '0 0 100px',
                padding: '14px 10px',
                textAlign: 'center',
                scrollSnapAlign: 'start',
                background: hasRain ? 'rgba(56, 189, 248, 0.08)' : 'rgba(16, 23, 38, 0.6)',
                border: hasRain ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                {idx === 0 ? 'Now' : formatHour(item.time)}
              </div>

              <div style={{ margin: '6px 0', display: 'flex', justifyContent: 'center' }}>
                {hasRain ? (
                  <CloudRain size={24} color="#38bdf8" />
                ) : item.cloud_cover_pct > 50 ? (
                  <Cloud size={24} color="#94a3b8" />
                ) : (
                  <Sun size={24} color="#f59e0b" />
                )}
              </div>

              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ffffff', margin: '4px 0' }}>
                {Math.round(item.temperature_c)}°
              </div>

              {/* Rain prob bar */}
              <div style={{ marginTop: '8px' }}>
                <div style={{ fontSize: '0.65rem', color: hasRain ? '#38bdf8' : 'var(--text-muted)', fontWeight: 600 }}>
                  {item.precipitation_probability_pct}% rain
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '4px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    borderRadius: '2px',
                    marginTop: '3px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${item.precipitation_probability_pct}%`,
                      height: '100%',
                      background: '#38bdf8',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
