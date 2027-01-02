// Gradient utilities for consistent visual theming across detail pages

// White text sits on these, so both ends keep a contrast of at least 4.5:1 with white.
export const blogGradients = [
  ['#4c5fc4', '#6b4596'],
  ['#a3359c', '#b8324a'],
  ['#1f6fb5', '#0b7285'],
  ['#14713f', '#0f766e'],
] as const;

export const forumGradients = [
  ['#0f766e', '#14713f'],
  ['#8f5a0a', '#b0450f'],
  ['#0b7285', '#8a3d63'],
  ['#4c5fc4', '#6b4596'],
] as const;

export const categoryIcons: Record<string, string> = {
  'general': 'chatbubble-outline',
  'help': 'help-circle-outline',
  'announcement': 'megaphone-outline',
  'question': 'help-outline',
  'discussion': 'people-outline',
  'bug': 'bug-outline',
  'feature': 'bulb-outline',
};

export function getGradientByString(str: string, gradients: readonly (readonly [string, string])[]): [string, string] {
  const index = Math.abs(str.split('').reduce((a, b) => a + b.charCodeAt(0), 0)) % gradients.length;
  return gradients[index] as [string, string];
}

export function getCategoryIcon(category: string): string {
  return categoryIcons[category.toLowerCase()] || 'chatbubble-outline';
}