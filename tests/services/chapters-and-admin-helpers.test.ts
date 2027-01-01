import { createChapter, listChapters } from '@/services/courses/curriculum-admin';
import { getPushAdminStats, sendQuickBroadcast } from '@/services/broadcast';
import { runDueEventReminders } from '@/services/events/eventsAdmin';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiDelete: jest.fn(),
  apiRequest: jest.fn(),
}));

const { apiGet, apiPost } = jest.requireMock('@/services/api/client');

describe('course chapters and minor admin helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists and creates course chapters', async () => {
    const chapter = {
      id: 'ch-1',
      course_id: 'c-1',
      sequence: 1,
      title: 'Foundations',
      description: 'Core intro',
      learning_objectives: ['Understand basics'],
      created_at: '2026-12-30T10:00:00Z',
    };
    apiGet.mockResolvedValueOnce([chapter]);
    const list = await listChapters('c-1', 'tok');
    expect(apiGet).toHaveBeenCalledWith('/courses/c-1/chapters', 'tok');
    expect(list).toHaveLength(1);
    expect(list[0].title).toBe('Foundations');

    apiPost.mockResolvedValueOnce(chapter);
    const created = await createChapter(
      'c-1',
      { sequence: 1, title: 'Foundations', description: 'Core intro' },
      'tok'
    );
    expect(apiPost).toHaveBeenCalledWith(
      '/courses/c-1/chapters',
      { sequence: 1, title: 'Foundations', description: 'Core intro' },
      'tok'
    );
    expect(created.id).toBe('ch-1');
  });

  it('sends quick broadcast using query parameters (FastAPI contract)', async () => {
    apiPost.mockResolvedValueOnce({
      message: 'Quick broadcast sent successfully',
      broadcast_id: 'b-1',
      target_count: 42,
      status: 'sent',
    });

    const res = await sendQuickBroadcast('tok', {
      title: 'Meeting Update',
      message: 'Room changed to 101',
      target_type: 'students',
    });

    expect(apiPost).toHaveBeenCalledWith(
      '/admin/broadcast/quick-send?title=Meeting+Update&message=Room+changed+to+101&target_type=students',
      {},
      'tok'
    );
    expect(res.broadcast_id).toBe('b-1');
    expect(res.target_count).toBe(42);
  });

  it('fetches push admin stats', async () => {
    apiGet.mockResolvedValueOnce({
      total_devices: 12,
      active_devices: 9,
      platform_breakdown: {
        android: { total: 8, active: 6 },
        ios: { total: 4, active: 3 },
      },
    });
    const stats = await getPushAdminStats('tok');
    expect(apiGet).toHaveBeenCalledWith('/push/admin/stats', 'tok');
    expect(stats.active_devices).toBe(9);
    expect(stats.platform_breakdown.android.active).toBe(6);
  });

  it('triggers due event reminders', async () => {
    apiPost.mockResolvedValueOnce({ sent_count: 3, items: [] });
    const res = await runDueEventReminders('tok');
    expect(apiPost).toHaveBeenCalledWith('/events/reminders/run', {}, 'tok');
    expect(res.sent_count).toBe(3);
  });
});
