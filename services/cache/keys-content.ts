import type { ResourceType } from '@/services/resources';

type PostType = 'blog' | 'forum';

/**
 * Query keys for blog, forum, announcements, the library, comments, reactions and home.
 * Invalidate `lists()` after a delete, and `all` after an edit.
 */
export const contentKeys = {
  blog: {
    all: ['blog'] as const,
    lists: () => ['blog', 'list'] as const,
    list: (filter: { drafts: boolean }) => ['blog', 'list', filter] as const,
    post: (slug: string) => ['blog', 'post', slug] as const,
  },
  forum: {
    all: ['forum'] as const,
    lists: () => ['forum', 'list'] as const,
    post: (id: string) => ['forum', 'post', id] as const,
  },
  announcements: {
    all: ['announcements'] as const,
    lists: () => ['announcements', 'list'] as const,
    item: (id: string) => ['announcements', 'item', id] as const,
  },
  library: {
    all: ['library'] as const,
    lists: () => ['library', 'list'] as const,
    list: (filter: { type: ResourceType; search: string }) => ['library', 'list', filter] as const,
    item: (id: string) => ['library', 'item', id] as const,
  },
  comments: (type: PostType, postId: string) => ['comments', type, postId] as const,
  reactions: (type: string, id: string) => ['reactions', type, id] as const,
  home: {
    all: ['home'] as const,
    events: () => ['home', 'events'] as const,
    attendance: () => ['home', 'attendance'] as const,
    profile: () => ['home', 'profile'] as const,
    appVersion: () => ['home', 'app-version'] as const,
  },
};
