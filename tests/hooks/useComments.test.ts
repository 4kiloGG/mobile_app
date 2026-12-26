import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useCommentActions, useCommentList } from '@/hooks/useComments';
import { contentKeys } from '@/services/cache/keys-content';
import * as BlogComments from '@/services/blog/comments';
import * as ForumComments from '@/services/forum/comments';
import { queryWrapper } from '../helpers/query';

jest.mock('@/services/blog/comments');
jest.mock('@/services/forum/comments');
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));

const blog = jest.mocked(BlogComments);
const forum = jest.mocked(ForumComments);

const comment = (id: string, extra: object = {}) => ({
  id,
  post_id: 'post-1',
  parent_id: null,
  depth: 0,
  author_user_id: 'u1',
  body_markdown: id,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  reply_count: 0,
  ...extra,
});
const page = (ids: string[], next_cursor: string | null = null) => ({
  comments: ids.map(id => comment(id)),
  next_cursor,
  has_more: next_cursor !== null,
});

describe('useCommentList', () => {
  beforeEach(() => jest.resetAllMocks());

  it('reads newest first across pages, though each page arrives oldest first', async () => {
    forum.listForumComments
      .mockResolvedValueOnce(page(['c3', 'c4'], 'older'))
      .mockResolvedValueOnce(page(['c1', 'c2']));
    const { wrapper } = queryWrapper();
    const { result } = renderHook(() => useCommentList('forum', 'post-1'), { wrapper });
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => { await result.current.loadMore(); });

    await waitFor(() => expect(result.current.items.map(c => c.id)).toEqual(['c4', 'c3', 'c2', 'c1']));
  });

  it('sends the token, because forum comments need sign-in', async () => {
    forum.listForumComments.mockResolvedValue(page(['c1']));
    const { wrapper } = queryWrapper();
    renderHook(() => useCommentList('forum', 'post-1'), { wrapper });

    await waitFor(() => expect(forum.listForumComments).toHaveBeenCalledWith('post-1', expect.anything(), 'token'));
  });

  it('loads replies of one comment only when they are opened', async () => {
    blog.listBlogComments.mockResolvedValue(page(['r1']));
    const { wrapper } = queryWrapper();
    const { result, rerender } = renderHook(
      ({ open }: { open: boolean }) => useCommentList('blog', 'post-1', { parentId: 'c1', enabled: open }),
      { wrapper, initialProps: { open: false } },
    );
    expect(blog.listBlogComments).not.toHaveBeenCalled();

    rerender({ open: true });

    await waitFor(() => expect(result.current.items.map(c => c.id)).toEqual(['r1']));
    expect(blog.listBlogComments).toHaveBeenCalledWith('post-1', expect.objectContaining({ parent_id: 'c1' }), 'token');
  });
});

describe('useCommentActions', () => {
  beforeEach(() => jest.resetAllMocks());

  function setup(type: 'blog' | 'forum') {
    const { client, wrapper } = queryWrapper();
    // The post and the lists show comment_count, so they must be marked for reload too.
    const postKey = [...contentKeys[type].all, 'some-post'];
    const otherKey = contentKeys.comments(type, 'another-post');
    client.setQueryData(postKey, { comment_count: 1 });
    client.setQueryData(otherKey, 'other');
    const stale = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated;
    const { result } = renderHook(() => ({
      list: useCommentList(type, 'post-1'),
      actions: useCommentActions(type, 'post-1'),
    }), { wrapper });
    return { result, stale, postKey, otherKey };
  }

  it('adding a comment reloads the comments and the comment count', async () => {
    blog.listBlogComments.mockResolvedValueOnce(page(['c1'])).mockResolvedValue(page(['c1', 'c2']));
    blog.createBlogComment.mockResolvedValue(comment('c2'));
    const { result, stale, postKey, otherKey } = setup('blog');
    await waitFor(() => expect(result.current.list.items).toHaveLength(1));

    await act(async () => { await result.current.actions.add({ body: 'hello', parentId: 'c1' }); });

    expect(blog.createBlogComment).toHaveBeenCalledWith('post-1', { body_markdown: 'hello', parent_id: 'c1' }, 'token');
    await waitFor(() => expect(result.current.list.items.map(c => c.id)).toEqual(['c2', 'c1']));
    expect(stale(postKey)).toBe(true);
    expect(stale(otherKey)).toBe(false);
  });

  it('deleting a comment reloads the comments and the comment count', async () => {
    forum.listForumComments.mockResolvedValueOnce(page(['c1', 'c2'])).mockResolvedValue(page(['c1']));
    const { result, stale, postKey } = setup('forum');
    await waitFor(() => expect(result.current.list.items).toHaveLength(2));

    await act(async () => { await result.current.actions.remove('c2'); });

    expect(forum.deleteForumComment).toHaveBeenCalledWith('c2', 'token');
    await waitFor(() => expect(result.current.list.items.map(c => c.id)).toEqual(['c1']));
    expect(stale(postKey)).toBe(true);
  });

  it('editing a comment shows the new text and leaves the count alone', async () => {
    forum.listForumComments
      .mockResolvedValueOnce(page(['c1']))
      .mockResolvedValue({ comments: [comment('c1', { body_markdown: 'new' })], next_cursor: null, has_more: false });
    const { result, stale, postKey } = setup('forum');
    await waitFor(() => expect(result.current.list.items).toHaveLength(1));

    await act(async () => { await result.current.actions.edit({ id: 'c1', body: 'new' }); });

    expect(forum.updateForumComment).toHaveBeenCalledWith('c1', { body_markdown: 'new' }, 'token');
    await waitFor(() => expect(result.current.list.items[0].body_markdown).toBe('new'));
    expect(stale(postKey)).toBe(false);
  });
});
