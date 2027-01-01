import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { UserApprovalCard } from '@/components/composite/UserApprovalCard';
import { rejectUser } from '@/services/admin';

jest.mock('@/services/admin', () => ({ approveUser: jest.fn(), rejectUser: jest.fn().mockResolvedValue({}) }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { token: 'tok' } }) }));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({ colors: {}, radii: {}, shadows: {}, spacing: {} }),
}));

const user = { user_id: 'u1', first_name: 'Sara', last_name: 'T', email: 's@aau.edu.et', created_at: '2026-12-01T00:00:00Z' } as any;

it('rejects a user with a typed reason on every platform', async () => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const onUserRejected = jest.fn();
  const view = render(<UserApprovalCard user={user} onUserApproved={jest.fn()} onUserRejected={onUserRejected} />);

  fireEvent.press(view.getByText('Reject'));
  fireEvent.changeText(view.getByLabelText('Reason for rejecting (optional)'), ' Not a member ');
  fireEvent.press(view.getByText('Reject user'));

  await waitFor(() => expect(rejectUser).toHaveBeenCalledWith('u1', 'Not a member', 'tok'));
  await waitFor(() => expect(onUserRejected).toHaveBeenCalledWith('u1'));
});
