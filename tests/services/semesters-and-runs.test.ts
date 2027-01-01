import {
  autoCompleteExpiredRuns,
  listSemesters,
  upsertSemester,
} from '@/services/semesters';
import {
  createCourseRun,
  dispatchCourseRun,
  listCourseRuns,
  listMyRegistrationRequests,
  respondToRegistrationRequest,
  updateCourseRun,
} from '@/services/course-runs';

describe('semesters and course runs services', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls semester endpoints and parses responses', async () => {
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          items: [{ id: 's1', ec_year: 2019, semester_number: 1, name: 'Sem 1', starts_on: '2026-09-15', ends_on: '2027-01-31' }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          id: 's1', ec_year: 2019, semester_number: 1, name: 'Sem 1', starts_on: '2026-09-15', ends_on: '2027-01-31',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ completed_count: 2, completed_run_ids: ['r1', 'r2'] }),
      });
    global.fetch = fetchMock as any;

    expect((await listSemesters('tok', 2019)).length).toBe(1);
    expect((await upsertSemester('tok', 2019, 1, { starts_on: '2026-09-15', ends_on: '2027-01-31' })).semester_number).toBe(1);
    expect((await autoCompleteExpiredRuns('tok')).completed_count).toBe(2);

    expect(fetchMock.mock.calls[0][0]).toContain('/semesters?ec_year=2019');
    expect(fetchMock.mock.calls[1][1].method).toBe('PUT');
    expect(fetchMock.mock.calls[2][0]).toContain('/admin/course-runs/auto-complete');
  });

  it('calls course run, dispatch, and invitation endpoints', async () => {
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          items: [{ id: 'r1', course_id: 'c1', ec_year: 2019, batch_year: 2016, status: 'open' }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        text: async () => JSON.stringify({
          id: 'r2', course_id: 'c1', ec_year: 2019, batch_year: 2016, status: 'open',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          id: 'r1', course_id: 'c1', ec_year: 2019, batch_year: 2016, extended_until: '2027-02-15', status: 'open',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          run_id: 'r1', mode: 'request_batch', invited_count: 5,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          items: [{
            id: 'req-1',
            run_id: 'r1',
            course_id: 'c1',
            course_title: 'Foundations',
            student_id: 'st-1',
            status: 'pending',
          }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          request: {
            id: 'req-1',
            run_id: 'r1',
            course_id: 'c1',
            student_id: 'st-1',
            status: 'accepted',
          },
          enrolled: true,
        }),
      });
    global.fetch = fetchMock as any;

    expect((await listCourseRuns('tok', 'c1')).length).toBe(1);
    expect((await createCourseRun('tok', 'c1', { ec_year: 2019, batch_year: 2016 })).id).toBe('r2');
    expect((await updateCourseRun('tok', 'r1', { extended_until: '2027-02-15' })).extended_until).toBe('2027-02-15');
    expect((await dispatchCourseRun('tok', 'r1', { mode: 'request_batch' })).invited_count).toBe(5);
    expect((await listMyRegistrationRequests('tok')).length).toBe(1);
    expect((await respondToRegistrationRequest('tok', 'req-1', 'accept')).enrolled).toBe(true);

    expect(fetchMock.mock.calls[2][1].method).toBe('PATCH');
    expect(fetchMock.mock.calls[3][0]).toContain('/course-runs/r1/dispatch');
    expect(fetchMock.mock.calls[4][0]).toContain('/course-runs/registration-requests/me');
    expect(fetchMock.mock.calls[5][0]).toContain('/course-runs/registration-requests/req-1/respond');
  });
});
