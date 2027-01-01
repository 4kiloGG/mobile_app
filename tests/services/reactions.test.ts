import { apiDelete, apiGet, apiRequest } from '@/services/api/client';
import { getForumPostReactions, removeForumPostReaction, setForumPostReaction } from '@/services/reactions';

jest.mock('@/services/api/client');

describe('reactions service', () => {
  // The shape of the API's ReactionSummaryResponse.
  const answer = { counts: { like: 2, love: 1 }, my_reaction: 'love' };
  const summary = { reaction_counts: { like: 2, love: 1 }, user_reaction: 'love', total_reactions: 3 };

  it('turns the API answer into a summary with a total', async () => {
    jest.mocked(apiGet).mockResolvedValue(answer);
    jest.mocked(apiRequest).mockResolvedValue(answer);
    jest.mocked(apiDelete).mockResolvedValue({ counts: {}, my_reaction: null });

    expect(await getForumPostReactions('p1', 't')).toEqual(summary);
    expect(await setForumPostReaction('p1', 'love', 't')).toEqual(summary);
    expect(await removeForumPostReaction('p1', 't')).toEqual({
      reaction_counts: {}, user_reaction: null, total_reactions: 0,
    });
  });
});
