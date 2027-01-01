import { Alert } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { usePagedList } from '@/hooks/usePagedList';
import { queryWrapper } from '../helpers/query';

const mockShow = jest.fn();
jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: mockShow }) }));

const LIST = ['posts', 'list'];

function setup(remove: jest.Mock, fetchPage: jest.Mock) {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const onDeleted = jest.fn();
  const { wrapper } = queryWrapper();
  const { result } = renderHook(() => ({
    list: usePagedList<{ id: string }>({ queryKey: LIST, fetchPage }),
    del: useConfirmDelete({ title: 'Delete post', message: 'Sure?', remove, listKey: LIST, onDeleted }),
  }), { wrapper });
  const press = (label: string) => alert.mock.calls.at(-1)?.[2]?.find(b => b.text === label)?.onPress?.();
  return { result, onDeleted, press };
}

describe('useConfirmDelete', () => {
  beforeEach(() => { jest.restoreAllMocks(); mockShow.mockReset(); });

  it('deletes after a confirm, leaves the screen and reloads the list', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    const fetchPage = jest.fn()
      .mockResolvedValueOnce({ items: [{ id: 'a' }, { id: 'b' }] })
      .mockResolvedValue({ items: [{ id: 'b' }] });
    const { result, onDeleted, press } = setup(remove, fetchPage);
    await waitFor(() => expect(result.current.list.items).toHaveLength(2));

    act(() => result.current.del.confirmDelete());
    expect(remove).not.toHaveBeenCalled();
    await act(async () => { press('Delete'); });

    await waitFor(() => expect(result.current.list.items.map(i => i.id)).toEqual(['b']));
    expect(remove).toHaveBeenCalledTimes(1);
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });

  it('stays on the screen and shows the reason when the delete fails', async () => {
    const remove = jest.fn().mockRejectedValue({ message: 'Server is down.', status: 500 });
    const fetchPage = jest.fn().mockResolvedValue({ items: [{ id: 'a' }] });
    const { result, onDeleted, press } = setup(remove, fetchPage);

    act(() => result.current.del.confirmDelete());
    await act(async () => { press('Delete'); });

    await waitFor(() => expect(mockShow).toHaveBeenCalledWith('Server is down.', 'error'));
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.del.deleting).toBe(false);
  });
});
