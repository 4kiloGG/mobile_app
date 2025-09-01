import React, { useState, useCallback } from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useThemeTokens } from '@/contexts/ThemeContext';
import MarkdownToolbar, { MarkdownAction } from '@/components/forms/MarkdownToolbar';

interface MarkdownEditorProps {
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  minHeight?: number;
  disabled?: boolean;
  /** When true starts in preview mode */
  startPreview?: boolean;
}

/**
 * Reusable markdown editing widget with a simple textarea + preview toggle.
 * Keeps styling minimal so forms can compose around it.
 */
export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write markdown...',
  minHeight = 160,
  disabled = false,
  startPreview = false,
}) => {
  const [preview, setPreview] = useState(startPreview);
  const { colors, mode } = useThemeTokens();

  const toggle = useCallback(() => setPreview(p => !p), []);

  const borderColor = mode === 'dark' ? colors.borderSubtle : colors.lemongrass + '55';
  return (
    <View className="mb-3">
      <MarkdownToolbar
        onAction={(a: MarkdownAction) => {
          if (a === 'preview') { toggle(); return; }
          if (preview) return; // editing disabled in preview
          // Basic markdown insertion heuristics
            // @ts-ignore text manipulation simplified
          if (a === 'bold') onChange(value + '**bold**');
          else if (a === 'italic') onChange(value + '*italic*');
          else if (a === 'h1') onChange(value + '\n\n# ');
          else if (a === 'h2') onChange(value + '\n\n## ');
          else if (a === 'ul') onChange(value + '\n\n- ');
          else if (a === 'quote') onChange(value + '\n\n> ');
          else if (a === 'code') onChange(value + '`code`');
          else if (a === 'codeBlock') onChange(value + '\n\n```\ncode\n```\n');
          else if (a === 'link') onChange(value + '[text](url)');
          else if (a === 'image') onChange(value + '![](image-url)');
        }}
        previewing={preview}
      />
      <View style={{ height: 12 }} />
      {preview ? (
  <View className="rounded-xl p-4" style={{ minHeight, backgroundColor: mode === 'dark' ? colors.surfaceAlt : colors.surface, borderWidth:1, borderColor }}>
          {value.trim().length ? <MarkdownRenderer content={value} /> : <Typography variant="bodySmMuted">Nothing to preview.</Typography>}
        </View>
      ) : (
        <TextInput
          value={value}
          onChangeText={onChange}
          // @ts-ignore - NativeWind className prop
          className="rounded-xl px-4 py-3"
          placeholder={placeholder}
          multiline
          editable={!disabled}
          style={{ minHeight, textAlignVertical: 'top', color: colors.charcoal, backgroundColor: mode==='dark' ? colors.codeBlockBgAlt : colors.bg, borderWidth:1, borderColor, fontSize:16, lineHeight:22 }}
        />
      )}
    </View>
  );
};

export default MarkdownEditor;
