import { apiGet, apiPost, apiRequest } from '@/services/api/client';
import { getRegistrationQr, listOpenCourseRuns, registerForCourseRun } from '@/services/course-runs';
import { updateCourse } from '@/services/courses/admin';
import { fetchCourseOfferings, updateOffering } from '@/services/courses/offerings';
import { createRecordingComment, getRecording, listCourseRecordings, listRecordingComments } from '@/services/courses/recordings';
import { getWeekQuiz, listMyQuizAttempts, submitQuizAttempt } from '@/services/quizzes';

jest.mock('@/services/api/client');

const STAMP = '2026-12-26T09:00:00+00:00';
const course = { id: 'c1', code: 'CRS-1', title: 'Faith', status: 'active', created_at: STAMP };
const offering = {
  id: 'o1', course_id: 'c1', meeting_day: 'monday', meeting_time: '18:00:00', timezone: 'Africa/Addis_Ababa',
  attendance_window_minutes: 90, release_offset_minutes: 60, created_at: STAMP, updated_at: STAMP, total_weeks: 0,
};
const recording = { id: 'r1', course_id: 'c1', title: 'Week 1', audio_url: 'https://a/1.mp3', created_at: STAMP };
const comment = { id: 'k1', recording_id: 'r1', student_id: 's1', body: 'Hi', sentiment: 'neutral', created_at: STAMP };
const attempt = {
  attempt_id: 'a1', quiz_id: 'q1', status: 'passed', score: 2, max_score: 2, passed: true, attempt_number: 1, submitted_at: STAMP,
};

describe('course calls use the routes the API has', () => {
  beforeEach(() => jest.resetAllMocks());

  it('updates a course and an offering with PATCH', async () => {
    jest.mocked(apiRequest).mockResolvedValueOnce({ course }).mockResolvedValueOnce(offering);

    await updateCourse('c1', { title: 'Faith' }, 't');
    await updateOffering('o1', { label: 'A' }, 't');

    expect(apiRequest).toHaveBeenNthCalledWith(1, '/courses/c1', { method: 'PATCH', body: '{"title":"Faith"}', token: 't' });
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/courses/offerings/o1', { method: 'PATCH', body: '{"label":"A"}', token: 't' });
  });

  it('asks for every class time, or only the caller\'s own', async () => {
    jest.mocked(apiGet).mockResolvedValue([offering]);

    await fetchCourseOfferings('c1', 't');
    await fetchCourseOfferings('c1', 't', { mine: true });

    expect(apiGet).toHaveBeenNthCalledWith(1, '/courses/c1/offerings', 't');
    expect(apiGet).toHaveBeenNthCalledWith(2, '/courses/c1/offerings?mine=true', 't');
  });

  it('reads recordings and their comments', async () => {
    jest.mocked(apiGet)
      .mockResolvedValueOnce({ items: [recording] })
      .mockResolvedValueOnce({ recording })
      .mockResolvedValueOnce({ comments: [comment], next_cursor: null, has_more: false });
    jest.mocked(apiPost).mockResolvedValue({ comment });

    expect(await listCourseRecordings('t', 'c1')).toHaveLength(1);
    expect((await getRecording('t', 'r1')).audio_url).toBe('https://a/1.mp3');
    expect((await listRecordingComments('t', 'r1', { cursor: STAMP, limit: 5, parentId: 'k0' })).comments[0].body).toBe('Hi');
    await createRecordingComment('t', 'r1', { body: 'Hi', parentId: 'k0' });

    expect(jest.mocked(apiGet).mock.calls.map(([path]) => path)).toEqual([
      '/courses/c1/recordings',
      '/courses/recordings/r1',
      '/courses/recordings/r1/comments?limit=5&cursor=2026-12-26T09%3A00%3A00%2B00%3A00&parent_id=k0',
    ]);
    expect(apiPost).toHaveBeenCalledWith('/courses/recordings/r1/comments', { body: 'Hi', parent_id: 'k0' }, 't');
  });

  it('lists open runs, registers and loads the registration QR', async () => {
    jest.mocked(apiGet)
      .mockResolvedValueOnce({ items: [{ id: 'run1', course_id: 'c1', ec_year: 2019, can_register: true, registered: false }] })
      .mockResolvedValueOnce({ run_id: 'run1', payload: 'run:run1', qr_code: 'cG5n' });
    jest.mocked(apiPost).mockResolvedValue({ run_id: 'run1', course_id: 'c1', student_id: 's1', already_registered: true });

    expect((await listOpenCourseRuns('t'))[0].can_register).toBe(true);
    expect((await registerForCourseRun('t', { qr_code: 'run:run1' })).already_registered).toBe(true);
    expect((await getRegistrationQr('t', 'run1')).qr_code).toBe('cG5n');

    expect(apiGet).toHaveBeenNthCalledWith(1, '/course-runs/open', 't');
    expect(apiPost).toHaveBeenCalledWith('/course-runs/registrations', { qr_code: 'run:run1' }, 't');
    expect(apiGet).toHaveBeenNthCalledWith(2, '/course-runs/run1/registration-qr', 't');
  });

  it('loads a quiz, sends the answers and lists the attempts', async () => {
    jest.mocked(apiGet)
      .mockResolvedValueOnce({
        quiz: { id: 'q1', week_id: 'w1', title: 'Quiz', passing_score: 1 },
        questions: [{ id: 'n1', question_type: 'short_answer', prompt: '?', points: 1, sequence: 1 }],
        attempt_number: 1, max_attempts: 2, remaining_attempts: 2, status: 'not_started',
      })
      .mockResolvedValueOnce({ attempts: [attempt] });
    jest.mocked(apiPost).mockResolvedValue(attempt);

    expect((await getWeekQuiz('t', 'w1')).questions[0].options).toEqual([]);
    expect((await submitQuizAttempt('t', 'q1', { n1: 'x', n2: ['a', 'b'] })).passed).toBe(true);
    expect(await listMyQuizAttempts('t', 'q1')).toHaveLength(1);

    expect(apiGet).toHaveBeenNthCalledWith(1, '/courses/weeks/w1/quiz/learner', 't');
    expect(apiPost).toHaveBeenCalledWith('/courses/quizzes/q1/attempts', {
      responses: [{ question_id: 'n1', value: 'x' }, { question_id: 'n2', value: ['a', 'b'] }],
    }, 't');
    expect(apiGet).toHaveBeenNthCalledWith(2, '/courses/quizzes/q1/attempts/me', 't');
  });
});
