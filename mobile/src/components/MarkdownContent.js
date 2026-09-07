import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

/**
 * Native Markdown renderer for React Native.
 * Parses and formats bold, italic, inline code, headers, bullets, and blockquotes.
 */
export function MarkdownContent({ content, style }) {
  if (!content) return null;

  // Helper to parse inline tokens: bold (**text**), code (`text`), italic (*text*)
  const renderInline = (text, baseStyle = {}) => {
    const parts = [];
    const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIdx = 0;
    let match;
    let keyIdx = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        parts.push(
          <Text key={`txt-${keyIdx++}`} style={[styles.inlineBase, baseStyle]}>
            {text.slice(lastIdx, match.index)}
          </Text>
        );
      }
      const token = match[0];
      if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <Text key={`code-${keyIdx++}`} style={styles.inlineCode}>
            {token.slice(1, -1)}
          </Text>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <Text key={`bold-${keyIdx++}`} style={[styles.inlineBase, styles.bold, baseStyle]}>
            {token.slice(2, -2)}
          </Text>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <Text key={`italic-${keyIdx++}`} style={[styles.inlineBase, styles.italic, baseStyle]}>
            {token.slice(1, -1)}
          </Text>
        );
      }
      lastIdx = match.index + token.length;
    }

    if (lastIdx < text.length) {
      parts.push(
        <Text key={`txt-end-${keyIdx++}`} style={[styles.inlineBase, baseStyle]}>
          {text.slice(lastIdx)}
        </Text>
      );
    }

    return parts.length > 0 ? parts : <Text style={[styles.inlineBase, baseStyle]}>{text}</Text>;
  };

  const lines = content.split('\n');
  const elements = [];
  let inCodeBlock = false;
  let codeBuffer = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code block start/end
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <View key={`codeblock-${i}`} style={styles.codeBlock}>
            <Text style={styles.codeBlockText}>{codeBuffer.join('\n')}</Text>
          </View>
        );
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    if (!trimmed) {
      elements.push(<View key={`spacer-${i}`} style={styles.spacer} />);
      continue;
    }

    // Dividers
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      elements.push(<View key={`hr-${i}`} style={styles.hr} />);
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(
        <View key={`h3-${i}`} style={styles.h3Container}>
          <Text style={styles.h3}>{renderInline(trimmed.slice(4), { color: colors.accentCyan, fontWeight: '700' })}</Text>
        </View>
      );
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <View key={`h2-${i}`} style={styles.h2Container}>
          <Text style={styles.h2}>{renderInline(trimmed.slice(3), { color: colors.accentCyan, fontWeight: '700' })}</Text>
        </View>
      );
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <View key={`h1-${i}`} style={styles.h1Container}>
          <Text style={styles.h1}>{renderInline(trimmed.slice(2), { color: colors.text, fontWeight: '800' })}</Text>
        </View>
      );
      continue;
    }

    // Unordered bullet item
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      elements.push(
        <View key={`bullet-${i}`} style={styles.bulletRow}>
          <View style={styles.bulletDot} />
          <Text style={styles.bulletText}>
            {renderInline(trimmed.slice(2))}
          </Text>
        </View>
      );
      continue;
    }

    // Numbered list item
    const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (numMatch) {
      elements.push(
        <View key={`num-${i}`} style={styles.numRow}>
          <Text style={styles.numPrefix}>{numMatch[1]}.</Text>
          <Text style={styles.numText}>
            {renderInline(numMatch[2])}
          </Text>
        </View>
      );
      continue;
    }

    // Regular paragraph
    elements.push(
      <Text key={`p-${i}`} style={styles.paragraph}>
        {renderInline(trimmed)}
      </Text>
    );
  }

  // Flush remaining code block if unclosed
  if (inCodeBlock && codeBuffer.length > 0) {
    elements.push(
      <View key="codeblock-end" style={styles.codeBlock}>
        <Text style={styles.codeBlockText}>{codeBuffer.join('\n')}</Text>
      </View>
    );
  }

  return <View style={[styles.container, style]}>{elements}</View>;
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  inlineBase: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.text,
  },
  bold: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  italic: {
    fontStyle: 'italic',
    color: colors.textSecondary,
  },
  inlineCode: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: colors.accentCyan,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  codeBlock: {
    backgroundColor: 'rgba(5, 8, 16, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 10,
    marginVertical: 4,
  },
  codeBlockText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: colors.primaryLight,
    lineHeight: 16,
  },
  h1Container: {
    marginTop: 6,
    marginBottom: 2,
  },
  h1: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  h2Container: {
    marginTop: 4,
    marginBottom: 2,
  },
  h2: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.accentCyan,
  },
  h3Container: {
    marginTop: 4,
    marginBottom: 2,
  },
  h3: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accentCyan,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.text,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginLeft: 4,
    marginVertical: 1,
  },
  bulletDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accentCyan,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
  },
  numRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginLeft: 4,
    marginVertical: 1,
  },
  numPrefix: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentCyan,
    marginTop: 1,
  },
  numText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
  },
  spacer: {
    height: 4,
  },
  hr: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 6,
  },
});
