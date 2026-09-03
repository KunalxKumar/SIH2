'use client';

import React, { useState } from 'react';
import { ToolCall } from '@/lib/types';
import { Terminal, ChevronDown, ChevronUp, Cpu, CheckCircle2, Clock } from 'lucide-react';

interface ToolTraceItemProps {
  toolCall: ToolCall;
}

export const ToolTraceItem: React.FC<ToolTraceItemProps> = ({ toolCall }) => {
  const [isOpen, setIsOpen] = useState(false);

  const getToolBadgeColor = (name: string) => {
    switch (name) {
      case 'get_current_weather':
      case 'get_weather_forecast':
        return { bg: 'rgba(56, 189, 248, 0.15)', text: '#38bdf8', border: 'rgba(56, 189, 248, 0.3)' };
      case 'assess_risk':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171', border: 'rgba(239, 68, 68, 0.3)' };
      case 'get_risk_map_data':
      case 'navigate_app':
        return { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399', border: 'rgba(16, 185, 129, 0.3)' };
      default:
        return { bg: 'rgba(148, 163, 184, 0.15)', text: '#cbd5e1', border: 'rgba(148, 163, 184, 0.3)' };
    }
  };

  const badge = getToolBadgeColor(toolCall.tool_name);

  return (
    <div
      style={{
        margin: '6px 0',
        borderRadius: '10px',
        background: 'rgba(11, 17, 32, 0.7)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Header bar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          fontSize: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cpu size={14} color="var(--accent-cyan)" />
          <span
            style={{
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '4px',
              background: badge.bg,
              color: badge.text,
              border: `1px solid ${badge.border}`,
              fontFamily: 'monospace',
            }}
          >
            {toolCall.tool_name}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>executed</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
            <Clock size={12} />
            <span>{toolCall.duration_ms || 120}ms</span>
          </div>
          <CheckCircle2 size={13} color="#10b981" />
          {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {/* Collapsible Details */}
      {isOpen && (
        <div
          style={{
            padding: '10px 12px',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            background: 'rgba(5, 8, 16, 0.85)',
            fontSize: '0.75rem',
            fontFamily: 'monospace',
          }}
        >
          <div style={{ marginBottom: '6px', color: 'var(--text-muted)' }}>
            <strong>ARGUMENTS:</strong>
            <pre style={{ margin: '4px 0', color: '#38bdf8', whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(toolCall.arguments, null, 2)}
            </pre>
          </div>

          <div style={{ color: 'var(--text-muted)' }}>
            <strong>OUTPUT SUMMARY:</strong>
            <pre style={{ margin: '4px 0', color: '#94a3b8', whiteSpace: 'pre-wrap', maxHeight: '140px', overflowY: 'auto' }}>
              {toolCall.result_summary}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
