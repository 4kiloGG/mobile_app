import {
  cancelFamilyChangeRequest,
  createFamilyChangeRequest,
  decideFamilyChangeRequest,
  listAdminFamilyChangeRequests,
  listMyFamilyChangeRequests,
} from '@/services/family-change-requests';

describe('family-change-requests service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls expected endpoints and parses responses', async () => {
    const sample = {
      id: 'fcr-1',
      student_id: 's-1',
      member_id: 'GG-2016-0001',
      current_family_id: 'fam-a',
      current_family_code: 'F01',
      assigned_family_id: 'fam-b',
      assigned_family_code: 'F02',
      reason: 'Schedule conflict',
      status: 'pending',
    };
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify(sample) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ items: [sample] }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ ...sample, status: 'cancelled' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ items: [sample] }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ ...sample, status: 'approved' }) });
    global.fetch = fetchMock as any;

    expect((await createFamilyChangeRequest('tok', 'Schedule conflict')).id).toBe('fcr-1');
    expect((await listMyFamilyChangeRequests('tok')).length).toBe(1);
    expect((await cancelFamilyChangeRequest('tok', 'fcr-1')).status).toBe('cancelled');
    expect((await listAdminFamilyChangeRequests('tok', 'pending')).length).toBe(1);
    expect((await decideFamilyChangeRequest('tok', 'fcr-1', { decision: 'approve', assigned_family_id: 'fam-b' })).status).toBe('approved');

    expect(fetchMock.mock.calls[0][0]).toContain('/families/change-requests');
    expect(fetchMock.mock.calls[1][0]).toContain('/families/change-requests/me');
    expect(fetchMock.mock.calls[2][0]).toContain('/families/change-requests/fcr-1/cancel');
    expect(fetchMock.mock.calls[3][0]).toContain('/families/change-requests?status=pending');
    expect(fetchMock.mock.calls[4][0]).toContain('/families/change-requests/fcr-1/decide');
  });
});
