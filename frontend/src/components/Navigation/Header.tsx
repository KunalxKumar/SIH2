import React from 'react';
import { UTTARAKHAND_DISTRICTS, SUPPORTED_LANGUAGES } from '@/lib/constants';
import { DistrictInfo, UserProfile } from '@/lib/types';
import { MapPin, ShieldAlert, Mic, ChevronDown, Globe } from 'lucide-react';
import { getTranslation } from '@/lib/translations';

interface HeaderProps {
  currentDistrict: DistrictInfo;
  onDistrictChange: (district: DistrictInfo) => void;
  currentLanguage: string;
  onLanguageChange?: (langCode: string) => void;
  onOpenVoiceOnboarding: () => void;
  userProfile: UserProfile;
  onProfileChange: (profile: UserProfile) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentDistrict,
  onDistrictChange,
  currentLanguage,
  onLanguageChange,
  onOpenVoiceOnboarding,
  userProfile,
  onProfileChange,
}) => {
  const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0];
  const t = getTranslation(currentLanguage);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(7, 9, 14, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '12px 16px',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        {/* Brand & Live Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--glow-cyan)',
            }}
          >
            <ShieldAlert size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.02em', color: '#ffffff' }}>
                Weather<span style={{ color: 'var(--accent-cyan)' }}>GPT</span>
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  background: 'rgba(56, 189, 248, 0.15)',
                  color: 'var(--accent-cyan)',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                }}
              >
                {t.header_tag}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: '#10b981',
                  boxShadow: '0 0 8px #10b981',
                  display: 'inline-block',
                }}
              />
              <span>{t.telemetry_active}</span>
            </div>
          </div>
        </div>

        {/* Right Controls: District Picker, Profile, Language Selector & Voice Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* District Dropdown */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(16, 23, 38, 0.9)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 10px',
              color: 'var(--text-primary)',
              fontSize: '0.85rem',
            }}
          >
            <MapPin size={15} color="var(--accent-cyan)" style={{ marginRight: '6px' }} />
            <select
              value={currentDistrict.name}
              onChange={(e) => {
                const found = UTTARAKHAND_DISTRICTS.find((d) => d.name === e.target.value);
                if (found) onDistrictChange(found);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                fontSize: 'inherit',
                fontFamily: 'inherit',
                outline: 'none',
                cursor: 'pointer',
                appearance: 'none',
                paddingRight: '18px',
                fontWeight: 600,
              }}
            >
              {UTTARAKHAND_DISTRICTS.map((d) => (
                <option key={d.name} value={d.name} style={{ background: '#0d121d', color: '#ffffff' }}>
                  {d.name} {d.landslide_prone ? '⛰️' : '🌊'}
                </option>
              ))}
            </select>
            <ChevronDown size={14} color="var(--text-muted)" style={{ position: 'absolute', right: '8px', pointerEvents: 'none' }} />
          </div>

          {/* Profile Switcher */}
          <div
            style={{
              display: 'flex',
              background: 'rgba(16, 23, 38, 0.9)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '2px',
            }}
          >
            {(['general', 'farmer', 'authority'] as UserProfile[]).map((p) => {
              const active = userProfile === p;
              const label = p === 'general' ? t.role_public : p === 'farmer' ? t.role_farmer : t.role_sdrf;
              return (
                <button
                  key={p}
                  onClick={() => onProfileChange(p)}
                  style={{
                    background: active ? 'var(--accent-blue)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-muted)',
                    border: 'none',
                    padding: '5px 9px',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Language Selector Dropdown */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(16, 23, 38, 0.9)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 8px',
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
            }}
          >
            <Globe size={14} color="var(--accent-cyan)" style={{ marginRight: '5px' }} />
            <select
              value={currentLanguage}
              onChange={(e) => onLanguageChange?.(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                fontSize: 'inherit',
                fontFamily: 'inherit',
                outline: 'none',
                cursor: 'pointer',
                appearance: 'none',
                paddingRight: '16px',
                fontWeight: 600,
              }}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} style={{ background: '#0d121d', color: '#ffffff' }}>
                  {l.native} ({l.name})
                </option>
              ))}
            </select>
            <ChevronDown size={13} color="var(--text-muted)" style={{ position: 'absolute', right: '6px', pointerEvents: 'none' }} />
          </div>

          {/* Voice Onboarding Trigger Pill */}
          <button
            onClick={onOpenVoiceOnboarding}
            className="pulse-live"
            title="Voice-first Language Detection"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(37, 99, 235, 0.3))',
              border: '1px solid rgba(56, 189, 248, 0.5)',
              borderRadius: 'var(--radius-full)',
              padding: '6px 12px',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Mic size={14} color="var(--accent-cyan)" />
            <span>{t.voice_onboard}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
