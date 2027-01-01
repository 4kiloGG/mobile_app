import {
  getAttendanceOverview,
  getMyScorecard,
  getRunAttendanceAnalytics,
  getStudentScorecard,
} from '@/services/attendance-analytics';

describe('attendance-analytics service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls scorecard and analytics endpoints and parses responses', async () => {
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          student_id: 's-1',
          member_id: 'GG-2016-0001',
          account_status: 'active',
          available_ec_years: [2019],
          course_attendance: {
            courses_registered: 1,
            courses_completed: 0,
            sessions_present: 2,
            sessions_held: 2,
            attendance_rate_pct: 100,
            runs: [],
          },
          event_attendance: {
            events_attended: 1,
            events_held: 2,
            attendance_rate_pct: 50,
            events: [],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          student_id: 's-2',
          account_status: 'active',
          available_ec_years: [],
          course_attendance: {
            courses_registered: 0, courses_completed: 0, sessions_present: 0, sessions_held: 0, runs: [],
          },
          event_attendance: {
            events_attended: 0, events_held: 0, events: [],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          run_id: 'r-1',
          course_id: 'c-1',
          ec_year: 2019,
          status: 'open',
          registered_count: 2,
          held_weeks: 1,
          total_checkins: 2,
          average_attendance_rate_pct: 100,
          weeks: [],
          students: [],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ec_year: 2019,
          batch_year: 2016,
          active_student_count: 2,
          course_totals: { total_runs: 1, total_registrations: 2, total_held_weeks: 1, total_checkins: 2 },
          event_totals: { total_events: 1, total_checkins: 1 },
          course_runs: [],
          events: [],
        }),
      });
    global.fetch = fetchMock as any;

    expect((await getMyScorecard('tok', 2019)).course_attendance.attendance_rate_pct).toBe(100);
    expect((await getStudentScorecard('tok', 's-2')).student_id).toBe('s-2');
    expect((await getRunAttendanceAnalytics('tok', 'r-1')).total_checkins).toBe(2);
    expect((await getAttendanceOverview('tok', { ec_year: 2019, batch_year: 2016 })).active_student_count).toBe(2);

    expect(fetchMock.mock.calls[0][0]).toContain('/attendance/scorecard/me?ec_year=2019');
    expect(fetchMock.mock.calls[1][0]).toContain('/attendance/scorecard/students/s-2');
    expect(fetchMock.mock.calls[2][0]).toContain('/attendance/analytics/runs/r-1');
    expect(fetchMock.mock.calls[3][0]).toContain('/attendance/analytics/overview?ec_year=2019&batch_year=2016');
  });
});
