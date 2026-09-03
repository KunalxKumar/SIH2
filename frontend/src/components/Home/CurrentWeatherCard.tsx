'use client';

import React from 'react';
import { NormalizedWeather, DistrictInfo } from '@/lib/types';
import { CloudRain, Wind, Droplets, Gauge, Compass, Sun, CloudLightning, ShieldCheck } from 'lucide-react';
import { getTranslation } from '@/lib/translations';

interface CurrentWeatherCardProps {
  weather: NormalizedWeather | null;
  district: DistrictInfo;
  isLoading: boolean;
  currentLanguage?: string;
}

export const CurrentWeatherCard: React.FC<CurrentWeatherCardProps> = ({
  weather,
  district,
  isLoading,
  currentLanguage = 'en',
}) => {
  const t = getTranslation(currentLanguage);

  if (isLoading || !weather) {
    return (
      <div className="glass-panel" style={{ padding: '24px', minHeight: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
          <div style={{ width: '16px', height: '16px', border: '2px solid var(--accent-cyan)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <span>{t.weather_syncing} ({district.name})</span>
        </div>
      </div>
    );
  }

  const getWeatherIcon = (code?: number | null) => {
    if (code === undefined || code === null) return <Sun size={48} color="#f59e0b" />;
    if (code >= 95) return <CloudLightning size={48} color="#f43f5e" />;
    if (code >= 51) return <CloudRain size={48} color="#38bdf8" />;
    if (code >= 1 && code <= 3) return <Sun size={48} color="#fbbf24" />;
    return <Sun size={48} color="#f59e0b" />;
  };

  return (
    <div
      className="glass-panel"
      style={{
        padding: '24px',
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(145deg, rgba(16, 23, 38, 0.85), rgba(10, 15, 26, 0.9))',
        border: '1px solid rgba(56, 189, 248, 0.25)',
      }}
    >
      {/* Decorative gradient orb */}
      <div
        style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '160px',
          height: '160px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%)',
          filter: 'blur(30px)',
          pointerEvents: 'none',
        }}
      />

      {/* Top row: District + Elevation tag + Telemetry source */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
              {district.name}
            </h2>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                background: 'rgba(255, 255, 255, 0.08)',
                color: 'var(--text-secondary)',
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              {district.elevation}
            </span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Uttarakhand Watershed • Lat {district.lat}°N, Lon {district.lon}°E
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.7rem',
            color: 'var(--accent-cyan)',
            background: 'rgba(56, 189, 248, 0.1)',
            padding: '4px 8px',
            borderRadius: '6px',
            border: '1px solid rgba(56, 189, 248, 0.2)',
          }}
        >
          <ShieldCheck size={13} />
          <span>Open-Meteo Multi-Model</span>
        </div>
      </div>

      {/* Main Temp & Condition */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span style={{ fontSize: '3.5rem', fontWeight: 800, color: '#ffffff', lineHeight: 1 }}>
            {Math.round(weather.temperature_c)}°
          </span>
          <span style={{ fontSize: '1.25rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            C
          </span>
          <div style={{ marginLeft: '8px' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {t.feels_like} <strong style={{ color: '#ffffff' }}>{Math.round(weather.feels_like_c)}°C</strong>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
              {weather.precipitation_mm > 0 ? `${t.rain}: ${weather.precipitation_mm} mm` : t.dry}
            </div>
          </div>
        </div>

        <div>
          {getWeatherIcon(weather.weather_code)}
        </div>
      </div>

      {/* Granular Telemetry Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
          gap: '10px',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Wind size={16} color="var(--accent-cyan)" />
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t.wind_speed}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{weather.wind_speed_kmh} km/h</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Droplets size={16} color="#38bdf8" />
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t.humidity}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{weather.humidity_pct}%</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Gauge size={16} color="#fbbf24" />
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t.pressure}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{Math.round(weather.pressure_hpa)} hPa</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Compass size={16} color="#34d399" />
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t.wind_dir}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>{weather.wind_direction_deg}°</div>
          </div>
        </div>
      </div>
    </div>
  );
};
