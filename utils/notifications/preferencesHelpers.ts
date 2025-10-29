// Helper functions for notification preferences

export function getCategoryLabel(key: string): string {
  switch (key) {
    case 'blog_updates': return 'Blog Updates';
    case 'blog_comments': return 'Blog Comments';
    case 'forum_comments': return 'Forum Comments';
    // ...other mappings
    default: return key;
  }
}
