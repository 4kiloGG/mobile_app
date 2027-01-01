import React from 'react';
import { render } from '@testing-library/react-native';
import { useAuthGate } from '../hooks/useAuthGate';
import { AuthContext } from '../contexts/AuthContext';

// Mock expo-router navigation hooks
const mockReplace = jest.fn();
let mockSegments: string[] = ['(main)', 'dashboard'];
let mockPathname = '/dashboard';

jest.mock('expo-router', () => {
  const actual = jest.requireActual('expo-router');
  return {
    ...actual,
    useRouter: () => ({ replace: mockReplace }),
    useSegments: () => mockSegments,
    usePathname: () => mockPathname,
  };
});

function GateInvoker() {
  useAuthGate();
  return null;
}

const baseAuth = { signIn: jest.fn(), signOut: jest.fn(), markProfileComplete: jest.fn() } as any;

function renderWithAuth(ctx: any) {
  return render(
    <AuthContext.Provider value={{ ...ctx }}>
      <GateInvoker />
    </AuthContext.Provider>
  );
}

describe('useAuthGate', () => {
  beforeEach(() => {
    mockSegments = ['(main)', 'dashboard'];
    mockPathname = '/dashboard';
    mockReplace.mockClear();
  });

  test('unauthenticated user on main route should redirect to login', () => {
    renderWithAuth({ token: null, user: null, loading: false, ...baseAuth });
    expect(mockReplace).toHaveBeenCalledWith('/(auth)/login');
  });

  test('unauthenticated user can see the welcome screen', () => {
    mockSegments = [];
    mockPathname = '/';
    renderWithAuth({ token: null, user: null, loading: false, ...baseAuth });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('signed-in user on Home is left alone, although its path is also /', () => {
    mockSegments = ['(main)'];
    mockPathname = '/';
    renderWithAuth({ token: 't', user: { id: 'u', token: 't', profileComplete: true }, loading: false, ...baseAuth });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('incomplete profile user on main route should redirect to onboarding', () => {
    renderWithAuth({ token: 't', user: { id: 'u', token: 't', profileComplete: false }, loading: false, ...baseAuth });
    expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/complete-profile');
  });

  test('complete profile user on main route stays (no redirect)', () => {
    renderWithAuth({ token: 't', user: { id: 'u', token: 't', profileComplete: true }, loading: false, ...baseAuth });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test.each(['pending', 'rejected', 'disabled', 'inactive'])(
    '%s account redirects to pending-approval screen',
    (accountStatus) => {
      renderWithAuth({
        token: 't',
        user: { id: 'u', token: 't', profileComplete: true, accountStatus },
        loading: false,
        ...baseAuth,
      });
      expect(mockReplace).toHaveBeenCalledWith('/(auth)/pending-approval');
    }
  );
});
