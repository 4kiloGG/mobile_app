import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useReaction } from '@/hooks/useReaction';
import * as ReactionsService from '@/services/reactions';
import type { ReactionSummary } from '@/services/reactions';
import { queryWrapper } from '../helpers/query';

const mockShow = jest.fn();
jest.mock('@/services/reactions');
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: mockShow }) }));

const service = jest.mocked(ReactionsService);

const summary = (user_reaction: string | null, reaction_counts: Record<string, number>): ReactionSummary => ({
  user_reaction,
  reaction_counts,
  total_reactions: Object.values(reaction_counts).reduce((sum, n) => sum + n, 0),
});

async function loaded(start: ReactionSummary) {
  service.getForumPostReactions.mockResolvedValue(start);
  const { wrapper } = queryWrapper();
  const { result } = renderHook(() => useReaction('forum_post', 'post-1'), { wrapper });
  await waitFor(() => expect(result.current.summary).toEqual(start));
  return result;
}

describe('useReaction', () => {
  beforeEach(() => jest.resetAllMocks());

  it('shows the reaction before the server answers', async () => {
    const result = await loaded(summary(null, { like: 2 }));
    let answer: (value: ReactionSummary) => void = () => undefined;
    service.setForumPostReaction.mockImplementation(() => new Promise(resolve => { answer = resolve; }));

    act(() => result.current.react('love'));

    await waitFor(() => expect(result.current.summary).toEqual(summary('love', { like: 2, love: 1 })));
    await act(async () => answer(summary('love', { like: 5, love: 1 })));
    await waitFor(() => expect(result.current.summary).toEqual(summary('love', { like: 5, love: 1 })));
  });

  it('puts the old reaction back and says so when the request fails', async () => {
    const before = summary('like', { like: 2 });
    const result = await loaded(before);
    let fail: (error: unknown) => void = () => undefined;
    service.setForumPostReaction.mockImplementation(() => new Promise((_, reject) => { fail = reject; }));

    act(() => result.current.react('love'));
    await waitFor(() => expect(result.current.summary).toEqual(summary('love', { like: 1, love: 1 })));
    await act(async () => fail({ message: 'Your account is graduated and read-only.', status: 403 }));

    await waitFor(() => expect(result.current.summary).toEqual(before));
    expect(mockShow).toHaveBeenCalledWith('Your account is graduated and read-only.', 'error');
  });

  it('removes the reaction when the same one is chosen again', async () => {
    const result = await loaded(summary('like', { like: 1 }));
    service.removeForumPostReaction.mockResolvedValue(summary(null, {}));

    act(() => result.current.react('like'));

    await waitFor(() => expect(result.current.summary).toEqual(summary(null, {})));
    expect(service.removeForumPostReaction).toHaveBeenCalledWith('post-1', 'token');
    expect(service.setForumPostReaction).not.toHaveBeenCalled();
  });

  it('ignores a second tap while the first is still being saved', async () => {
    const result = await loaded(summary(null, {}));
    service.setForumPostReaction.mockImplementation(() => new Promise(() => undefined));

    act(() => result.current.react('like'));
    await waitFor(() => expect(result.current.saving).toBe(true));
    act(() => result.current.react('love'));

    expect(service.setForumPostReaction).toHaveBeenCalledTimes(1);
  });
});
