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
    usePathname: () => mockPathname
  };
});

function GateInvoker() {
  useAuthGate();
  return null;
}

const baseAuth = { signIn: jest.fn(), signOut: jest.fn(), markProfileComplete: jest.fn() } as any;

function renderWithAuth(ctx: any) {
  return render(
    <AuthContext.Provider value={{ ...ctx }}>{/* gate only */}<GateInvoker /></AuthContext.Provider>
  );
}

describe('useAuthGate', () => {
  test('unauthenticated user on main route should redirect to login', () => {
    mockSegments = ['(main)', 'dashboard'];
    mockPathname = '/dashboard';
    mockReplace.mockClear();
    renderWithAuth({ token: null, user: null, loading: false, ...baseAuth });
    expect(mockReplace).toHaveBeenCalledWith('/(auth)/login');
  });

  test('incomplete profile user on main route should redirect to onboarding', () => {
  mockSegments = ['(main)', 'dashboard'];
  mockPathname = '/dashboard';
  mockReplace.mockClear();
  renderWithAuth({ token: 't', user: { id: 'u', token: 't', profileComplete: false }, loading: false, ...baseAuth });
  expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/complete-profile');
  });

  test('complete profile user on main route stays (no redirect)', () => {
    mockSegments = ['(main)', 'dashboard'];
    mockPathname = '/dashboard';
    mockReplace.mockClear();
    renderWithAuth({ token: 't', user: { id: 'u', token: 't', profileComplete: true }, loading: false, ...baseAuth });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  // Removed welcome screen specific tests since unauth now always routes to login
});
