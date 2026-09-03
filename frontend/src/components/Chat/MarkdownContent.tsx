'use client';

import React from 'react';

interface MarkdownContentProps {
  content: string;
}

export const MarkdownContent: React.FC<MarkdownContentProps> = ({ content }) => {
  // Helper to render inline formatting (bold, italic, inline code)
  const renderInline = (text: string): React.ReactNode => {
    // Split by inline code, bold, and italic tokens
    const parts: React.ReactNode[] = [];
    // Regex matches: `code`, **bold**, *italic*
    const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;

    let keyCounter = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        parts.push(text.slice(lastIdx, match.index));
      }
      const token = match[0];
      if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={keyCounter++}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: 'var(--accent-cyan)',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '0.85em',
              fontFamily: 'monospace',
            }}
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={keyCounter++} style={{ fontWeight: 700, color: '#f8fafc' }}>
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={keyCounter++} style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>
            {token.slice(1, -1)}
          </em>
        );
      }
      lastIdx = match.index + token.length;
    }

    if (lastIdx < text.length) {
      parts.push(text.slice(lastIdx));
    }

    return parts.length > 0 ? parts : text;
  };

  // Split lines and group into blocks
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let currentList: { type: 'ul' | 'ol'; items: string[] } | null = null;

  const flushList = () => {
    if (!currentList) return;
    if (currentList.type === 'ul') {
      elements.push(
        <ul
          key={`ul-${elements.length}`}
          style={{
            margin: '8px 0 12px 18px',
            paddingLeft: '6px',
            listStyleType: 'disc',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          {currentList.items.map((item, idx) => (
            <li key={idx} style={{ lineHeight: 1.55 }}>
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
    } else {
      elements.push(
        <ol
          key={`ol-${elements.length}`}
          style={{
            margin: '8px 0 12px 18px',
            paddingLeft: '6px',
            listStyleType: 'decimal',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          {currentList.items.map((item, idx) => (
            <li key={idx} style={{ lineHeight: 1.55 }}>
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
    }
    currentList = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Dividers
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      flushList();
      elements.push(
        <hr
          key={`hr-${elements.length}`}
          style={{
            border: 'none',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            margin: '14px 0',
          }}
        />
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h4
          key={`h4-${elements.length}`}
          style={{
            fontSize: '1.05rem',
            fontWeight: 700,
            color: 'var(--accent-cyan)',
            margin: '14px 0 6px 0',
            letterSpacing: '-0.01em',
          }}
        >
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      continue;
    }
    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h3
          key={`h3-${elements.length}`}
          style={{
            fontSize: '1.2rem',
            fontWeight: 800,
            color: '#ffffff',
            margin: '16px 0 8px 0',
            letterSpacing: '-0.02em',
          }}
        >
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      continue;
    }
    if (trimmed.startsWith('# ')) {
      flushList();
      elements.push(
        <h2
          key={`h2-${elements.length}`}
          style={{
            fontSize: '1.35rem',
            fontWeight: 800,
            color: '#ffffff',
            margin: '18px 0 10px 0',
          }}
        >
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      continue;
    }

    // Bullet lists (* item or - item)
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      const itemText = trimmed.slice(2);
      if (currentList && currentList.type === 'ul') {
        currentList.items.push(itemText);
      } else {
        flushList();
        currentList = { type: 'ul', items: [itemText] };
      }
      continue;
    }

    // Numbered lists (1. item, 2. item)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      const itemText = numMatch[2];
      if (currentList && currentList.type === 'ol') {
        currentList.items.push(itemText);
      } else {
        flushList();
        currentList = { type: 'ol', items: [itemText] };
      }
      continue;
    }

    // Standard Paragraph
    flushList();
    elements.push(
      <p
        key={`p-${elements.length}`}
        style={{
          margin: '6px 0',
          lineHeight: 1.6,
          color: 'var(--text-secondary)',
        }}
      >
        {renderInline(trimmed)}
      </p>
    );
  }

  flushList();

  return (
    <div style={{ fontSize: '0.92rem', lineHeight: 1.6 }}>
      {elements}
    </div>
  );
};
