// Minimal inline code block highlighter (very lightweight placeholder).
// For now we just tint keywords for a few common languages (js/ts/json) using regex.
// This avoids pulling large highlight.js dependency. Extend as needed.
export function highlightCode(code: string, lang?: string): string {
  const language = (lang || '').toLowerCase();
  if (!['js', 'ts', 'javascript', 'typescript', 'json'].includes(language)) {
    return escapeHtml(code);
  }
  let escaped = escapeHtml(code);
  const keywords = ['const', 'let', 'var', 'function', 'return', 'async', 'await', 'if', 'else', 'for', 'while', 'true', 'false', 'null'];
  const kwRegex = new RegExp(`\\b(${keywords.join('|')})\\b`, 'g');
  escaped = escaped.replace(kwRegex, '<span class="mdkw">$1</span>');
  return escaped;
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export const markdownStyles = {
  codeInline: { backgroundColor: 'rgba(0,0,0,0.08)', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4 },
  codeBlock: { backgroundColor: 'rgba(0,0,0,0.06)', padding: 12, borderRadius: 8, fontFamily: 'mono' },
};
