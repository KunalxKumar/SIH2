'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X, Mountain } from 'lucide-react';
import { searchLocations } from '@/lib/api';
import { LocationSearchResult, DistrictInfo } from '@/lib/types';

interface LocationSearchBarProps {
  onLocationSelect: (location: DistrictInfo) => void;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const LocationSearchBar: React.FC<LocationSearchBarProps> = ({
  onLocationSelect,
  placeholder = 'Search any location, city, shrine...',
  style,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let active = true;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const data = await searchLocations(trimmed);
        if (active) {
          setResults(data);
          setIsOpen(data.length > 0);
        }
      } catch (err) {
        console.warn('Location search error:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (loc: LocationSearchResult) => {
    const elevationLabel = loc.elevation_m
      ? loc.elevation_m >= 1500
        ? 'High Alpine'
        : loc.elevation_m >= 800
        ? 'Mid-Himalayan'
        : 'Plains / Lowlands'
      : 'Valley';

    const districtInfo: DistrictInfo = {
      name: loc.name,
      lat: loc.latitude,
      lon: loc.longitude,
      elevation: `${elevationLabel} (${loc.elevation_m ? Math.round(loc.elevation_m) + 'm' : 'Elevated'})`,
      flood_prone: true,
      landslide_prone: (loc.elevation_m || 0) > 400,
    };

    onLocationSelect(districtInfo);
    setQuery(loc.name);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter' && selectedIndex >= 0 && selectedIndex < results.length) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'inline-block',
        width: '100%',
        maxWidth: '320px',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: 'rgba(16, 23, 38, 0.88)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '10px',
          padding: '6px 10px',
          transition: 'border-color 0.2s, box-shadow 0.2s',
          boxShadow: isOpen ? '0 0 12px rgba(56, 189, 248, 0.25)' : 'none',
        }}
      >
        <Search size={15} color="var(--accent-cyan)" style={{ flexShrink: 0, marginRight: '8px' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (!val || val.trim().length < 2) {
              setResults([]);
              setIsLoading(false);
            }
            setIsOpen(true);
            setSelectedIndex(-1);
          }}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          style={{
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#ffffff',
            fontSize: '0.84rem',
            width: '100%',
          }}
        />
        {isLoading && <Loader2 size={14} className="spin" style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />}
        {!isLoading && query && (
          <button
            onClick={() => {
              setQuery('');
              setResults([]);
              setIsOpen(false);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && results.length > 0 && (
        <div
          className="glass-panel"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            background: 'rgba(10, 15, 29, 0.98)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
            maxHeight: '280px',
            overflowY: 'auto',
            zIndex: 1000,
            padding: '4px',
          }}
        >
          {results.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <div
                key={`${item.name}-${item.latitude}-${item.longitude}-${idx}`}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                  color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                  fontSize: '0.82rem',
                  transition: 'background 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <MapPin size={14} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {[item.district, item.state, item.country].filter(Boolean).join(', ')}
                    </div>
                  </div>
                </div>

                {item.elevation_m !== undefined && item.elevation_m !== null && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      fontSize: '0.68rem',
                      color: 'var(--accent-cyan)',
                      background: 'rgba(56, 189, 248, 0.1)',
                      border: '1px solid rgba(56, 189, 248, 0.2)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      flexShrink: 0,
                      marginLeft: '6px',
                    }}
                  >
                    <Mountain size={11} />
                    <span>{Math.round(item.elevation_m)}m</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
