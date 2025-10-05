import { listStudents } from '../../services/families';

// Mock apiGet
jest.mock('../../services/api/client', () => ({
  apiGet: jest.fn(async (_path: string) => ({ items: [], next_cursor: null })),
  apiPost: jest.fn(),
}));

const { apiGet } = jest.requireMock('../../services/api/client');

describe('listStudents', () => {
  const token = 't';
  it('builds query string with all params', async () => {
    await listStudents(token, { search: 'ann', department: 'ENG', academic_year: '2025', limit: 50, cursor: 'abc' });
    expect(apiGet).toHaveBeenCalledWith('/students/?search=ann&department=ENG&academic_year=2025&limit=50&cursor=abc', token);
  });
  it('omits empty params', async () => {
    (apiGet as jest.Mock).mockClear();
    await listStudents(token, {});
    expect(apiGet).toHaveBeenCalledWith('/students/', token);
  });
});
