import { listAllStudents, listStudents } from '../../services/families';

// Mock apiGet
jest.mock('../../services/api/client', () => ({
  apiGet: jest.fn(async (_path: string) => ({ items: [], next_cursor: null })),
  apiPost: jest.fn(),
}));

const { apiGet } = jest.requireMock('../../services/api/client');

describe('listStudents', () => {
  const token = 't';
  beforeEach(() => {
    (apiGet as jest.Mock).mockClear();
  });
  it('builds query string with all params', async () => {
    await listStudents(token, { search: 'ann', department: 'ENG', academic_year: '2025', limit: 50, cursor: 'abc' });
    expect(apiGet).toHaveBeenCalledWith('/students/?search=ann&department=ENG&academic_year=2025&limit=50&cursor=abc', token);
  });
  it('omits empty params', async () => {
    await listStudents(token, {});
    expect(apiGet).toHaveBeenCalledWith('/students/', token);
  });
});

describe('listAllStudents', () => {
  const token = 't';
  beforeEach(() => {
    (apiGet as jest.Mock).mockReset();
  });

  it('paginates through next_cursor and forwards filters', async () => {
    (apiGet as jest.Mock)
      .mockResolvedValueOnce({ items: [{ id: 's1', full_name: 'One' }], next_cursor: 'c1' })
      .mockResolvedValueOnce({ items: [{ id: 's2', full_name: 'Two' }], next_cursor: null });

    const all = await listAllStudents(token, { account_status: 'graduated' });
    expect(all.map(s => s.id)).toEqual(['s1', 's2']);
    expect(apiGet).toHaveBeenNthCalledWith(1, '/students/?account_status=graduated&limit=200', token);
    expect(apiGet).toHaveBeenNthCalledWith(2, '/students/?account_status=graduated&limit=200&cursor=c1', token);
  });

  it('stops cleanly if the server repeats a cursor', async () => {
    (apiGet as jest.Mock)
      .mockResolvedValueOnce({ items: [{ id: 's1', full_name: 'One' }], next_cursor: 'loop' })
      .mockResolvedValueOnce({ items: [{ id: 's2', full_name: 'Two' }], next_cursor: 'loop' });

    const all = await listAllStudents(token, { pageSize: 100 });
    expect(all.map(s => s.id)).toEqual(['s1', 's2']);
    expect(apiGet).toHaveBeenCalledTimes(2);
  });
});
