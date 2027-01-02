import { act, renderHook } from '@testing-library/react-native';
import { Keyboard } from 'react-native';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';

it('follows the keyboard and stops listening when the screen goes away', () => {
  const handlers: Record<string, () => void> = {};
  const remove = jest.fn();
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event: string, handler: any) => {
    handlers[event] = handler;
    return { remove } as any;
  });
  const { result, unmount } = renderHook(() => useKeyboardOpen());
  expect(result.current).toBe(false);
  act(() => handlers.keyboardDidShow());
  expect(result.current).toBe(true);
  act(() => handlers.keyboardDidHide());
  expect(result.current).toBe(false);
  unmount();
  expect(remove).toHaveBeenCalledTimes(2);
});
