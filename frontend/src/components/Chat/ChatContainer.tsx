'use client';

import React, { useRef, useEffect } from 'react';
import { ChatMessage, DistrictInfo, UserProfile } from '@/lib/types';
import { ToolTraceItem } from './ToolTraceItem';
import { ChatActionCards } from './ChatActionCards';
import { ChatInput } from './ChatInput';
import { MarkdownContent } from './MarkdownContent';
import { ShieldAlert, Bot, User, Sparkles } from 'lucide-react';

interface ChatContainerProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  onNavigate: (screen: string, params?: any) => void;
  currentDistrict: DistrictInfo;
  userProfile: UserProfile;
  currentLanguage?: string;
  onVoiceTrigger: () => void;
}

export const ChatContainer: React.FC<ChatContainerProps> = ({
  messages,
  isLoading,
  onSendMessage,
  onNavigate,
  currentDistrict,
  userProfile,
  currentLanguage = 'en',
  onVoiceTrigger,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 140px)', paddingBottom: '30px' }}>
      {/* Top Context Subheader */}
      <div
        style={{
          padding: '10px 16px',
          background: 'rgba(16, 23, 38, 0.6)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.78rem',
          color: 'var(--text-secondary)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
          <span>
            Context: <strong style={{ color: '#ffffff' }}>{currentDistrict.name}</strong> ({currentDistrict.elevation}) • Profile: <strong style={{ color: '#ffffff' }}>{userProfile.toUpperCase()}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-cyan)' }}>
          <Sparkles size={13} />
          <span style={{ fontWeight: 600 }}>Gemini 3.8 Flash • Live Telemetry</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div style={{ flex: 1, padding: '16px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start',
                marginBottom: '20px',
              }}
            >
              {/* Sender Tag */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.7rem',
                  color: 'var(--text-muted)',
                  marginBottom: '4px',
                  padding: '0 4px',
                }}
              >
                {isUser ? (
                  <>
                    <span>You</span>
                    <User size={12} />
                  </>
                ) : (
                  <>
                    <Bot size={12} color="var(--accent-cyan)" />
                    <span>WeatherGPT Agent</span>
                  </>
                )}
                <span>• {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>

              {/* Message Bubble / Container */}
              <div
                style={{
                  maxWidth: '85%',
                  background: isUser
                    ? 'linear-gradient(135deg, #0284c7, #2563eb)'
                    : 'rgba(16, 23, 38, 0.85)',
                  border: isUser ? 'none' : '1px solid var(--border-subtle)',
                  borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  padding: '14px 18px',
                  boxShadow: 'var(--shadow-sm)',
                  color: '#ffffff',
                }}
              >
                {/* Render Tool Calls if present (Agent Transparency Trace) */}
                {!isUser && msg.tool_calls && msg.tool_calls.length > 0 && (
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', color: 'var(--accent-cyan)', fontWeight: 700, marginBottom: '6px' }}>
                      <Sparkles size={12} />
                      <span>REASONING & TELEMETRY TOOL TRACES ({msg.tool_calls.length}):</span>
                    </div>
                    {msg.tool_calls.map((tc, idx) => (
                      <ToolTraceItem key={idx} toolCall={tc} />
                    ))}
                  </div>
                )}

                {/* Text Content with Markdown rendering */}
                {isUser ? (
                  <div style={{ fontSize: '0.92rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    {msg.content}
                  </div>
                ) : (
                  <MarkdownContent content={msg.content} />
                )}

                {/* Render Action Cards if returned */}
                {!isUser && msg.cards && (
                  <ChatActionCards cards={msg.cards} onNavigate={onNavigate} />
                )}
              </div>
            </div>
          );
        })}

        {/* Loading / Execution Bubble */}
        {isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', color: 'var(--accent-cyan)', marginBottom: '4px' }}>
              <Bot size={12} color="var(--accent-cyan)" />
              <span>WeatherGPT is orchestrating tools...</span>
            </div>
            <div
              className="glass-panel"
              style={{
                padding: '12px 18px',
                borderRadius: '16px 16px 16px 4px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-cyan)', animation: 'pulseGlow 1s infinite' }} />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Querying Open-Meteo & calculating watershed risk vector...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Input Component */}
      <ChatInput
        onSendMessage={onSendMessage}
        isLoading={isLoading}
        currentLanguage={currentLanguage}
        onVoiceTrigger={onVoiceTrigger}
      />
    </div>
  );
};
