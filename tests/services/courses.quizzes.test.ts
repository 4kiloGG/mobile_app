import type {
  QuizQuestionAdminResponse,
  QuizQuestion,
  WeekQuizCreateRequest,
  WeekQuizLearnerResponse,
  QuizAttemptSummary,
} from '../../schemas/courses';

jest.mock('../../services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiDelete: jest.fn(),
  apiRequest: jest.fn(),
}));

const client = jest.requireMock('../../services/api/client') as {
  apiGet: jest.Mock;
  apiPost: jest.Mock;
  apiDelete: jest.Mock;
  apiRequest: jest.Mock;
};

const quizzesModule = jest.requireActual<typeof import('../../services/courses/quizzes')>('../../services/courses/quizzes');
const {
  fetchWeekQuizAdmin,
  createWeekQuiz,
  updateWeekQuiz,
  deleteWeekQuiz,
  createQuizQuestion,
  updateQuizQuestion,
  deleteQuizQuestion,
  fetchWeekQuizLearner,
  submitWeekQuizAttempt,
  listQuizAttempts,
} = quizzesModule;

const sampleQuiz: QuizQuestionAdminResponse = {
  quiz: {
    id: 'quiz-1',
    week_id: 'week-1',
    title: 'Week 1 Quiz',
    description: 'Basics review',
    passing_score: 6,
    time_limit_minutes: 30,
    max_attempts: 2,
    published: false,
    created_by: 'user-1',
    updated_by: 'user-1',
    created_at: new Date('2025-11-01T12:00:00Z'),
    updated_at: new Date('2025-11-01T12:00:00Z'),
  },
  questions: [],
};

const sampleQuestion: QuizQuestion = {
  id: 'question-1',
  quiz_id: 'quiz-1',
  question_type: 'multiple_choice',
  prompt: 'What is 2 + 2?',
  options: ['3', '4', '5'],
  answer_key: '4',
  points: 2,
  sequence: 1,
  created_at: new Date('2025-11-01T12:00:00Z'),
  updated_at: new Date('2025-11-01T12:00:00Z'),
};

const sampleLearnerQuiz: WeekQuizLearnerResponse = {
  quiz: sampleQuiz.quiz,
  questions: [
    {
      id: 'question-1',
      question_type: 'multiple_choice',
      prompt: 'What is 2 + 2?',
      options: ['3', '4', '5'],
      points: 2,
      sequence: 1,
    },
  ],
  attempt_number: 1,
  max_attempts: 2,
  remaining_attempts: 2,
  status: 'not_started',
  last_score: null,
  last_max_score: null,
};

const sampleAttempt: QuizAttemptSummary = {
  attempt_id: 'attempt-1',
  quiz_id: 'quiz-1',
  student_id: 'student-1',
  status: 'passed',
  score: 8,
  max_score: 10,
  passed: true,
  attempt_number: 1,
  started_at: new Date('2025-11-02T10:00:00Z'),
  submitted_at: new Date('2025-11-02T10:05:00Z'),
};

describe('services/courses/quizzes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetchWeekQuizAdmin retrieves quiz detail for admins', async () => {
    client.apiGet.mockResolvedValue({ ...sampleQuiz, quiz: { ...sampleQuiz.quiz, created_at: sampleQuiz.quiz.created_at.toISOString(), updated_at: sampleQuiz.quiz.updated_at.toISOString() } });

    const result = await fetchWeekQuizAdmin('week-1', 'token');

    expect(client.apiGet).toHaveBeenCalledWith('/courses/weeks/week-1/quiz', 'token');
    expect(result.quiz.id).toBe('quiz-1');
    expect(result.questions).toHaveLength(0);
  });

  it('createWeekQuiz posts metadata and returns parsed quiz', async () => {
    const payload: WeekQuizCreateRequest = {
      title: 'Week 1 Quiz',
      description: 'Basics review',
      passing_score: 6,
      time_limit_minutes: 30,
      max_attempts: 2,
    };
    client.apiPost.mockResolvedValue(sampleQuiz);

    const response = await createWeekQuiz('week-1', payload, 'token');

    expect(client.apiPost).toHaveBeenCalledWith('/courses/weeks/week-1/quiz', payload, 'token');
    expect(response.quiz.title).toBe(payload.title);
  });

  it('updateWeekQuiz patches quiz fields', async () => {
    client.apiRequest.mockResolvedValue(sampleQuiz);

    const response = await updateWeekQuiz('quiz-1', { published: true }, 'token');

    expect(client.apiRequest).toHaveBeenCalledTimes(1);
    const [path, requestOptions] = client.apiRequest.mock.calls[0];
    expect(path).toBe('/courses/quizzes/quiz-1');
    expect(requestOptions).toEqual(expect.objectContaining({ method: 'PATCH', token: 'token' }));
    expect(JSON.parse(requestOptions.body)).toEqual(expect.objectContaining({ published: true }));
    expect(response.quiz.id).toBe('quiz-1');
  });

  it('deleteWeekQuiz calls delete endpoint', async () => {
    await deleteWeekQuiz('week-1', 'token');
    expect(client.apiDelete).toHaveBeenCalledWith('/courses/weeks/week-1/quiz', 'token');
  });

  it('createQuizQuestion submits question payloads', async () => {
    client.apiPost.mockResolvedValue(sampleQuestion);

    const result = await createQuizQuestion('quiz-1', {
      question_type: 'multiple_choice',
      prompt: sampleQuestion.prompt,
      options: sampleQuestion.options,
      answer_key: '4',
      points: 2,
      sequence: 1,
    },
    'token');

    expect(client.apiPost).toHaveBeenCalledWith('/courses/quizzes/quiz-1/questions', expect.objectContaining({
      prompt: sampleQuestion.prompt,
    }), 'token');
    expect(result.id).toBe('question-1');
  });

  it('updateQuizQuestion patches existing question', async () => {
    client.apiRequest.mockResolvedValue(sampleQuestion);

    const updated = await updateQuizQuestion('question-1', { prompt: 'Updated prompt' }, 'token');

    expect(client.apiRequest).toHaveBeenCalledTimes(1);
    const [questionPath, questionOptions] = client.apiRequest.mock.calls[0];
    expect(questionPath).toBe('/courses/quizzes/questions/question-1');
    expect(questionOptions).toEqual(expect.objectContaining({ method: 'PATCH', token: 'token' }));
    expect(JSON.parse(questionOptions.body)).toEqual(expect.objectContaining({ prompt: 'Updated prompt' }));
    expect(updated.prompt).toBe('What is 2 + 2?');
  });

  it('deleteQuizQuestion hits delete endpoint', async () => {
    await deleteQuizQuestion('question-1', 'token');
    expect(client.apiDelete).toHaveBeenCalledWith('/courses/quizzes/questions/question-1', 'token');
  });

  it('fetchWeekQuizLearner retrieves the learner view', async () => {
    client.apiGet.mockResolvedValue({
      ...sampleLearnerQuiz,
      quiz: {
        ...sampleLearnerQuiz.quiz,
        created_at: sampleLearnerQuiz.quiz.created_at.toISOString(),
        updated_at: sampleLearnerQuiz.quiz.updated_at.toISOString(),
      },
    });

    const learner = await fetchWeekQuizLearner('week-1', 'token');

    expect(client.apiGet).toHaveBeenCalledWith('/courses/weeks/week-1/quiz/learner', 'token');
    expect(learner.questions).toHaveLength(1);
    expect(learner.status).toBe('not_started');
  });

  it('submitWeekQuizAttempt posts answers and returns summary', async () => {
    client.apiPost.mockResolvedValue({
      ...sampleAttempt,
      started_at: sampleAttempt.started_at.toISOString(),
      submitted_at: sampleAttempt.submitted_at ? sampleAttempt.submitted_at.toISOString() : null,
    });

    const summary = await submitWeekQuizAttempt('quiz-1', {
      responses: [{ question_id: 'question-1', value: '4' }],
    }, 'token');

    expect(client.apiPost).toHaveBeenCalledWith('/courses/quizzes/quiz-1/attempts', { responses: [{ question_id: 'question-1', value: '4' }] }, 'token');
    expect(summary.passed).toBe(true);
  });

  it('listQuizAttempts fetches attempt history', async () => {
    client.apiGet.mockResolvedValue({
      attempts: [
        {
          ...sampleAttempt,
          started_at: sampleAttempt.started_at.toISOString(),
          submitted_at: sampleAttempt.submitted_at ? sampleAttempt.submitted_at.toISOString() : null,
        },
      ],
    });

    const log = await listQuizAttempts('quiz-1', 'token');

    expect(client.apiGet).toHaveBeenCalledWith('/courses/quizzes/quiz-1/attempts', 'token');
    expect(log.attempts).toHaveLength(1);
    expect(log.attempts[0].attempt_id).toBe('attempt-1');
  });
});
