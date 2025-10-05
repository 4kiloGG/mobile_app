// Gradient utilities for consistent visual theming across detail pages

export const blogGradients = [
  ['#667eea', '#764ba2'],
  ['#f093fb', '#f5576c'],
  ['#4facfe', '#00f2fe'],
  ['#43e97b', '#38f9d7'],
] as const;

export const forumGradients = [
  ['#11998e', '#38ef7d'],
  ['#fdc830', '#f37335'],
  ['#a8edea', '#fed6e3'],
  ['#667eea', '#764ba2'],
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