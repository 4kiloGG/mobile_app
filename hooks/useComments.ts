import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { usePagedList } from '@/hooks/usePagedList';
import * as BlogComments from '@/services/blog/comments';
import { contentKeys } from '@/services/cache/keys-content';
import * as ForumComments from '@/services/forum/comments';

export type CommentType = 'blog' | 'forum';
export type PostComment = BlogComments.BlogComment | ForumComments.ForumComment;

const PAGE_SIZE = 20;

function requireToken(token: string | null): string {
  if (!token) throw new Error('Please sign in again.');
  return token;
}

/** A post's comments, or with `parentId` the replies to one of them. Newest first. */
export function useCommentList(
  type: CommentType,
  postId: string,
  { parentId, enabled = true }: { parentId?: string; enabled?: boolean } = {},
) {
  const { token } = useAuth();
  return usePagedList<PostComment>({
    queryKey: [...contentKeys.comments(type, postId), parentId ?? 'root'],
    enabled: enabled && Boolean(token),
    fetchPage: async cursor => {
      const list = type === 'blog' ? BlogComments.listBlogComments : ForumComments.listForumComments;
      const page = await list(postId, { parent_id: parentId, cursor, limit: PAGE_SIZE }, requireToken(token));
      // The API pages from new to old, but sorts each page from old to new.
      return { items: [...page.comments].reverse(), next_cursor: page.next_cursor };
    },
  });
}

export function useCommentActions(type: CommentType, postId: string) {
  const { token } = useAuth();
  const client = useQueryClient();

  const reloadComments = () => client.invalidateQueries({ queryKey: contentKeys.comments(type, postId) });
  // The post and the post lists carry `comment_count`.
  const reloadCommentsAndCount = () => {
    void client.invalidateQueries({ queryKey: contentKeys[type].all });
    return reloadComments();
  };

  const add = useMutation({
    mutationFn: ({ body, parentId }: { body: string; parentId?: string }) => {
      const create = type === 'blog' ? BlogComments.createBlogComment : ForumComments.createForumComment;
      return create(postId, { body_markdown: body, parent_id: parentId }, requireToken(token));
    },
    onSuccess: reloadCommentsAndCount,
  });

  const edit = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => {
      const update = type === 'blog' ? BlogComments.updateBlogComment : ForumComments.updateForumComment;
      return update(id, { body_markdown: body }, requireToken(token));
    },
    onSuccess: reloadComments,
  });

  const remove = useMutation({
    mutationFn: (id: string) => {
      const del = type === 'blog' ? BlogComments.deleteBlogComment : ForumComments.deleteForumComment;
      return del(id, requireToken(token));
    },
    onSuccess: reloadCommentsAndCount,
  });

  return {
    add: add.mutateAsync,
    adding: add.isPending,
    edit: edit.mutateAsync,
    editing: edit.isPending,
    remove: remove.mutateAsync,
    removing: remove.isPending,
  };
}
