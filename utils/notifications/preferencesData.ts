// Data model for notification categories and channels

export const preferencesCategories = [
  {
    key: 'blog',
    label: 'Blog',
    children: [
      { key: 'blog_updates', label: 'Updates' },
      { key: 'blog_comments', label: 'Comments' },
    ],
  },
  {
    key: 'forum',
    label: 'Forum',
    children: [
      { key: 'forum_comments', label: 'Comments' },
    ],
  },
  // ...other categories
];
