import React from 'react';
// @ts-ignore - types may not exist until dependency installed
import Markdown from 'react-native-markdown-display';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { highlightCode } from '@/utils/syntaxHighlight';
import { Text } from 'react-native';

interface Props { content: string; }

export default function MarkdownRenderer({ content }: Props) {
  const { colors, mode } = useThemeTokens();
  const baseText = { color: mode === 'dark' ? colors.charcoal : colors.charcoal, fontSize: 16, lineHeight: 24 } as const;
  return (
    <Markdown
      style={{
        body: baseText,
        heading1: { ...baseText, fontSize: 28, lineHeight: 34, fontWeight: '700', marginTop: 20, marginBottom: 12 },
        heading2: { ...baseText, fontSize: 22, lineHeight: 30, fontWeight: '700', marginTop: 18, marginBottom: 10 },
        paragraph: { marginTop: 4, marginBottom: 12 },
        bullet_list: { marginBottom: 12 },
        list_item: { marginBottom: 6 },
        code_inline: { backgroundColor: mode === 'dark' ? '#22322D' : '#F1F1F1', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4 },
        code_block: { backgroundColor: mode === 'dark' ? '#1A2925' : '#F5F5F5', padding: 12, borderRadius: 10, fontFamily: 'monospace' },
        fence: { backgroundColor: mode === 'dark' ? '#1A2925' : '#F5F5F5', padding: 12, borderRadius: 10 },
        link: { color: colors.primary },
        bullet_list_icon: { color: colors.primary },
      }}
      rules={{
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        fence: (node: any, _children: any, _parent: any, styles: any) => {
          const lang = (node.info || '').trim();
          const html = highlightCode(node.content, lang);
          return <Text key={node.key} style={styles.code_block}>{html}</Text>;
        },
      }}
    >
      {content}
    </Markdown>
  );
}
