import { useAuth } from '@/contexts/AuthContext';
import { usePagedList } from '@/hooks/usePagedList';
import type { BlogPost } from '@/schemas/blog/post';
import type { ForumPost } from '@/schemas/forum/post';
import { listAnnouncements } from '@/services/announcements/announcements';
import type { AnnouncementSummary } from '@/services/announcements/announcements';
import { fetchBlogPosts } from '@/services/blog';
import { contentKeys } from '@/services/cache/keys-content';
import { fetchForumPosts } from '@/services/forum';
import { listResources } from '@/services/resources';
import type { Resource, ResourceType } from '@/services/resources';

const PAGE_SIZE = 20;

export function useBlogPosts() {
  const { token, isAdmin } = useAuth();
  return usePagedList<BlogPost>({
    queryKey: contentKeys.blog.list({ drafts: isAdmin }),
    fetchPage: cursor => fetchBlogPosts({ limit: PAGE_SIZE, cursor, includeDrafts: isAdmin }, token),
  });
}

export function useForumPosts() {
  const { token } = useAuth();
  return usePagedList<ForumPost>({
    queryKey: contentKeys.forum.lists(),
    fetchPage: cursor => fetchForumPosts({ limit: PAGE_SIZE, cursor }, token ?? undefined),
    enabled: Boolean(token),
  });
}

export function useAnnouncements() {
  return usePagedList<AnnouncementSummary>({
    queryKey: contentKeys.announcements.lists(),
    fetchPage: cursor => listAnnouncements({ limit: PAGE_SIZE, cursor: cursor ?? undefined }),
  });
}

export function useResources(type: ResourceType, search: string) {
  const { token } = useAuth();
  return usePagedList<Resource>({
    queryKey: contentKeys.library.list({ type, search }),
    fetchPage: cursor => listResources({ type, q: search || null, limit: PAGE_SIZE, cursor }, token ?? undefined),
    enabled: Boolean(token),
  });
}
