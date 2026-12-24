import {
  cancelRepeatRequest,
  createRepeatRequest,
  decideRepeatRequest,
  listAdminRepeatRequests,
  listMyRepeatRequests,
} from '@/services/repeat-requests';
import { apiGet, apiPost } from '@/services/api/client';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
}));

const mockedGet = apiGet as jest.Mock;
const mockedPost = apiPost as jest.Mock;

const sample = {
  id: 'rr-1',
  student_id: 'stu-1',
  student_name: 'Abebe Kebede',
  from_batch_year: 2016,
  to_batch_year: 2017,
  reason: 'Retake',
  status: 'pending' as const,
  decision_note: null,
  decided_by: null,
  decided_at: null,
  created_at: '2026-12-23T09:00:00Z',
};

describe('repeat-requests service', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPost.mockReset();
  });

  it('creates, lists, and cancels student repeat requests', async () => {
    mockedPost.mockResolvedValueOnce(sample);
    const created = await createRepeatRequest('tok', 'Retake');
    expect(mockedPost).toHaveBeenCalledWith('/repeat-requests', { reason: 'Retake' }, 'tok');
    expect(created.to_batch_year).toBe(2017);

    mockedGet.mockResolvedValueOnce({ items: [sample] });
    const mine = await listMyRepeatRequests('tok');
    expect(mockedGet).toHaveBeenCalledWith('/repeat-requests/me', 'tok');
    expect(mine).toHaveLength(1);

    mockedPost.mockResolvedValueOnce({ ...sample, status: 'cancelled' });
    const cancelled = await cancelRepeatRequest('tok', 'rr-1');
    expect(mockedPost).toHaveBeenCalledWith('/repeat-requests/rr-1/cancel', {}, 'tok');
    expect(cancelled.status).toBe('cancelled');
  });

  it('lists and decides repeat requests as admin', async () => {
    mockedGet.mockResolvedValueOnce({ items: [sample] });
    const items = await listAdminRepeatRequests('admin-tok', 'pending');
    expect(mockedGet).toHaveBeenCalledWith('/admin/repeat-requests?status=pending', 'admin-tok');
    expect(items[0].student_name).toBe('Abebe Kebede');

    mockedPost.mockResolvedValueOnce({
      request: { ...sample, status: 'approved', decision_note: 'ok' },
      batch_year: 2017,
      joined_on: '2026-12-23',
      year_of_study: 3,
    });
    const res = await decideRepeatRequest('admin-tok', 'rr-1', { decision: 'approve', note: 'ok' });
    expect(mockedPost).toHaveBeenCalledWith(
      '/admin/repeat-requests/rr-1/decide',
      { decision: 'approve', note: 'ok' },
      'admin-tok'
    );
    expect(res.batch_year).toBe(2017);
  });
});
