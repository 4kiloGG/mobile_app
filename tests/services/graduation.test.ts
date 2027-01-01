import { accountStatusSchema } from '@/schemas/auth';
import {
  _bindAuthAccess,
  apiRequest,
  normalizeError,
} from '@/services/api/client';
import {
  getGraduationSettings,
  getMyYearlyWrap,
  graduateStudent,
  listEligibleForGraduation,
  reinstateStudent,
  runGraduation,
  updateGraduationSettings,
} from '@/services/graduation';

describe('graduation schemas, api errors, and service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    _bindAuthAccess(() => null);
  });

  it('accepts graduated in accountStatusSchema', () => {
    expect(accountStatusSchema.parse('graduated')).toBe('graduated');
  });

  it('normalizes account_graduated without invoking onAccountNotActive', async () => {
    const err = normalizeError({ detail: 'account_graduated' }, 403);
    expect(err.code).toBe('account_graduated');
    expect(err.message).toBe('Your account is graduated and read-only.');

    const onAccountNotActive = jest.fn();
    _bindAuthAccess(() => ({ token: 'tok', onAccountNotActive }));

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ error: { code: '403', message: 'account_graduated' } }),
    }) as any;

    await expect(apiRequest('/course-runs/registrations', { method: 'POST', token: 'tok' })).rejects.toMatchObject({
      code: 'account_graduated',
    });
    expect(onAccountNotActive).not.toHaveBeenCalled();
  });

  it('calls expected graduation endpoints and parses responses', async () => {
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ program_length_years: 5 }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ program_length_years: 4 }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ec_year: 2019, program_length_years: 4, items: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ec_year: 2019,
          graduated_count: 1,
          graduated_student_ids: ['s-1'],
          skipped_student_ids: [],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ student_id: 's-1', account_status: 'graduated', graduated_ec_year: 2019 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ student_id: 's-1', account_status: 'active', graduated_ec_year: null }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          student_id: 's-1',
          account_status: 'graduated',
          available_ec_years: [2018],
          totals: { courses_taken: 1, courses_completed: 1, course_sessions_present: 4, events_attended: 2 },
          years: [],
          families: [],
          batch_history: [],
        }),
      });
    global.fetch = fetchMock as any;

    expect((await getGraduationSettings('t')).program_length_years).toBe(5);
    expect((await updateGraduationSettings('t', 4)).program_length_years).toBe(4);
    expect((await listEligibleForGraduation('t', { batch_year: 2015 })).ec_year).toBe(2019);
    expect((await runGraduation('t', { student_ids: ['s-1'] })).graduated_count).toBe(1);
    expect((await graduateStudent('t', 's-1', 2019)).account_status).toBe('graduated');
    expect((await reinstateStudent('t', 's-1')).account_status).toBe('active');
    expect((await getMyYearlyWrap('t', 2018)).totals.events_attended).toBe(2);

    expect(fetchMock.mock.calls[0][0]).toContain('/admin/graduation/settings');
    expect(fetchMock.mock.calls[1][1].method).toBe('PATCH');
    expect(fetchMock.mock.calls[2][0]).toContain('/admin/graduation/eligible?batch_year=2015');
    expect(fetchMock.mock.calls[3][0]).toContain('/admin/graduation/run');
    expect(fetchMock.mock.calls[4][0]).toContain('/admin/students/s-1/graduate?ec_year=2019');
    expect(fetchMock.mock.calls[5][0]).toContain('/admin/students/s-1/reinstate');
    expect(fetchMock.mock.calls[6][0]).toContain('/profile/me/yearly-wrap?ec_year=2018');
  });
});
