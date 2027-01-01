import {
  createQuizQuestion,
  createWeekQuiz,
  deleteQuizQuestion,
  deleteWeekQuiz,
  getWeekQuizAdmin,
  listQuizAttemptsAdmin,
  updateQuizQuestion,
  updateWeekQuiz,
} from '@/services/quizzes';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiDelete: jest.fn(),
  apiRequest: jest.fn(),
}));

const { apiGet, apiPost, apiDelete, apiRequest } = jest.requireMock('@/services/api/client');

const quiz = {
  id: 'q1',
  week_id: 'w1',
  title: 'Week 1 Quiz',
  description: 'Check understanding',
  passing_score: 2,
  time_limit_minutes: 15,
  max_attempts: 3,
  published: false,
  created_at: '2026-12-30T00:00:00Z',
  updated_at: '2026-12-30T00:00:00Z',
};

const question = {
  id: 'qq1',
  quiz_id: 'q1',
  question_type: 'multiple_choice' as const,
  prompt: 'Capital of Ethiopia?',
  options: ['Addis Ababa', 'Hawassa'],
  answer_key: 'Addis Ababa',
  points: 2,
  sequence: 1,
};

describe('admin quiz services', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads admin quiz and returns null on 404', async () => {
    apiGet.mockResolvedValueOnce({ quiz, questions: [question] });
    const res = await getWeekQuizAdmin('tok', 'w1');
    expect(apiGet).toHaveBeenCalledWith('/courses/weeks/w1/quiz', 'tok');
    expect(res?.quiz.id).toBe('q1');
    expect(res?.questions).toHaveLength(1);

    apiGet.mockRejectedValueOnce({ status: 404, message: 'course_week_quiz_not_found' });
    await expect(getWeekQuizAdmin('tok', 'w-missing')).resolves.toBeNull();

    apiGet.mockRejectedValueOnce({ status: 500, message: 'server_error' });
    await expect(getWeekQuizAdmin('tok', 'w1')).rejects.toMatchObject({ status: 500 });
  });

  it('creates, updates, and deletes a week quiz', async () => {
    apiPost.mockResolvedValueOnce({ quiz, questions: [] });
    const created = await createWeekQuiz('tok', 'w1', {
      title: 'Week 1 Quiz',
      passing_score: 2,
      max_attempts: 3,
    });
    expect(apiPost).toHaveBeenCalledWith(
      '/courses/weeks/w1/quiz',
      { title: 'Week 1 Quiz', passing_score: 2, max_attempts: 3 },
      'tok'
    );
    expect(created.quiz.id).toBe('q1');

    apiRequest.mockResolvedValueOnce({ quiz: { ...quiz, published: true }, questions: [] });
    const updated = await updateWeekQuiz('tok', 'q1', { published: true });
    expect(apiRequest).toHaveBeenCalledWith('/courses/quizzes/q1', {
      method: 'PATCH',
      body: JSON.stringify({ published: true }),
      token: 'tok',
    });
    expect(updated.quiz.published).toBe(true);

    apiDelete.mockResolvedValueOnce(undefined);
    await deleteWeekQuiz('tok', 'w1');
    expect(apiDelete).toHaveBeenCalledWith('/courses/weeks/w1/quiz', 'tok');
  });

  it('creates, updates, and deletes quiz questions', async () => {
    apiPost.mockResolvedValueOnce(question);
    const created = await createQuizQuestion('tok', 'q1', {
      question_type: 'multiple_choice',
      prompt: 'Capital of Ethiopia?',
      options: ['Addis Ababa', 'Hawassa'],
      answer_key: 'Addis Ababa',
      points: 2,
    });
    expect(apiPost).toHaveBeenCalledWith(
      '/courses/quizzes/q1/questions',
      {
        question_type: 'multiple_choice',
        prompt: 'Capital of Ethiopia?',
        options: ['Addis Ababa', 'Hawassa'],
        answer_key: 'Addis Ababa',
        points: 2,
      },
      'tok'
    );
    expect(created.id).toBe('qq1');

    apiRequest.mockResolvedValueOnce({ ...question, prompt: 'Updated prompt' });
    const updated = await updateQuizQuestion('tok', 'qq1', { prompt: 'Updated prompt' });
    expect(apiRequest).toHaveBeenCalledWith('/courses/quizzes/questions/qq1', {
      method: 'PATCH',
      body: JSON.stringify({ prompt: 'Updated prompt' }),
      token: 'tok',
    });
    expect(updated.prompt).toBe('Updated prompt');

    apiDelete.mockResolvedValueOnce(undefined);
    await deleteQuizQuestion('tok', 'qq1');
    expect(apiDelete).toHaveBeenCalledWith('/courses/quizzes/questions/qq1', 'tok');
  });

  it('lists all quiz attempts for admins', async () => {
    apiGet.mockResolvedValueOnce({
      attempts: [
        {
          attempt_id: 'a1',
          quiz_id: 'q1',
          student_id: 's1',
          status: 'passed',
          score: 2,
          max_score: 2,
          passed: true,
          attempt_number: 1,
          started_at: '2026-12-30T00:00:00Z',
          submitted_at: '2026-12-30T00:05:00Z',
        },
      ],
    });
    const list = await listQuizAttemptsAdmin('tok', 'q1');
    expect(apiGet).toHaveBeenCalledWith('/courses/quizzes/q1/attempts', 'tok');
    expect(list).toHaveLength(1);
    expect(list[0].student_id).toBe('s1');
  });
});
