import {
  approveUser,
  getStudentBatchHistory,
  updateStudentBatch,
} from '@/services/admin';
import { getMyBatchHistory } from '@/services/profile';
import { listAllUnassignedStudents, listStudents } from '@/services/families';
import { profileSchema } from '@/schemas/profile';
import { apiGet, apiPost, apiRequest } from '@/services/api/client';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiRequest: jest.fn(),
}));

const mockedGet = apiGet as jest.Mock;
const mockedPost = apiPost as jest.Mock;
const mockedRequest = apiRequest as jest.Mock;

describe('batch alignment services and schemas', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPost.mockReset();
    mockedRequest.mockReset();
  });

  it('passes confirmed batch_year when approving a user', async () => {
    mockedPost.mockResolvedValueOnce({ message: 'User approved successfully' });
    await approveUser('u-1', 'tok', { batch_year: 2018 });
    expect(mockedPost).toHaveBeenCalledWith('/admin/users/u-1/approve', { batch_year: 2018 }, 'tok');
  });

  it('updates student batch via PATCH /admin/students/{id}/batch', async () => {
    mockedRequest.mockResolvedValueOnce({
      student_id: 's-1',
      batch_year: 2017,
      joined_on: '2024-09-12',
      year_of_study: 3,
    });
    const res = await updateStudentBatch('s-1', { batch_year: 2017, note: 'fix' }, 'tok');
    expect(mockedRequest).toHaveBeenCalledWith('/admin/students/s-1/batch', {
      method: 'PATCH',
      body: JSON.stringify({ batch_year: 2017, note: 'fix' }),
      token: 'tok',
    });
    expect(res.year_of_study).toBe(3);
  });

  it('fetches admin and student batch history', async () => {
    const entry = {
      id: 'h-1',
      student_id: 's-1',
      from_batch_year: 2016,
      to_batch_year: 2017,
      joined_on: '2024-09-12',
      reason: 'admin_correction',
      changed_by: 'u-admin',
      note: null,
      created_at: '2026-12-23T09:00:00Z',
    };
    mockedGet.mockResolvedValueOnce({ items: [entry] });
    const adminHist = await getStudentBatchHistory('s-1', 'tok');
    expect(mockedGet).toHaveBeenCalledWith('/admin/students/s-1/batch-history', 'tok');
    expect(adminHist[0].reason).toBe('admin_correction');

    mockedGet.mockResolvedValueOnce({ items: [entry] });
    const myHist = await getMyBatchHistory('tok');
    expect(mockedGet).toHaveBeenCalledWith('/profile/me/batch-history', 'tok');
    expect(myHist[0].to_batch_year).toBe(2017);
  });

  it('passes batch_year and unassigned_only to GET /students/', async () => {
    mockedGet.mockResolvedValueOnce({
      items: [
        {
          id: 's-1',
          full_name: 'One A',
          department: 'CS',
          academic_year: null,
          batch_year: 2016,
          joined_on: '2023-09-12',
          year_of_study: 4,
        },
      ],
      next_cursor: null,
    });
    const res = await listStudents('tok', { batch_year: 2016, unassigned_only: true });
    expect(mockedGet).toHaveBeenCalledWith('/students/?batch_year=2016&unassigned_only=true', 'tok');
    expect(res.items[0].batch_year).toBe(2016);
    expect(res.items[0].year_of_study).toBe(4);
  });

  it('loads every unassigned-student page with the allocation filter', async () => {
    const student = (id: string) => ({
      id,
      full_name: id,
      department: 'CS',
      academic_year: null,
      batch_year: 2016,
      joined_on: '2023-09-12',
      year_of_study: 4,
    });
    mockedGet
      .mockResolvedValueOnce({ items: [student('s-1')], next_cursor: 'next-page' })
      .mockResolvedValueOnce({ items: [student('s-2')], next_cursor: null });

    const result = await listAllUnassignedStudents('tok', 'Abel');

    expect(result.map(item => item.id)).toEqual(['s-1', 's-2']);
    expect(mockedGet).toHaveBeenNthCalledWith(1, '/students/?search=Abel&unassigned_only=true&limit=100', 'tok');
    expect(mockedGet).toHaveBeenNthCalledWith(2, '/students/?search=Abel&unassigned_only=true&limit=100&cursor=next-page', 'tok');
  });

  it('parses batch_year, joined_on, and year_of_study on profileSchema', () => {
    const parsed = profileSchema.parse({
      user_id: 'u-1',
      academic_year: '4',
      batch_year: 2016,
      joined_on: '2023-09-12',
      year_of_study: 4,
      account_verified: 'active',
    });
    expect(parsed.batch_year).toBe(2016);
    expect(parsed.year_of_study).toBe(4);
  });
});
