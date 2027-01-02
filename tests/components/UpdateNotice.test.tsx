import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Linking, Platform } from 'react-native';

import { UpdateNotice } from '@/components/composite/home/UpdateNotice';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { apiGet } from '@/services/api/client';
import { isNewerVersion } from '@/services/app-version';

import { queryWrapper } from '../helpers/query';

jest.mock('@/services/api/client', () => ({ apiGet: jest.fn() }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.9.0' } } }));

const show = (reply: Promise<unknown>) => {
  jest.mocked(apiGet).mockReturnValue(reply as any);
  return render(<ThemeProvider><UpdateNotice /></ThemeProvider>, queryWrapper());
};

describe('update notice', () => {
  const realOS = Platform.OS;
  beforeEach(() => { Platform.OS = 'android'; });
  afterEach(() => { Platform.OS = realOS; });

  it.each([
    ['1.10.0', '1.9.0', true],
    ['2.0.0', '1.9.9', true],
    ['1.9.0', '1.9.0', false],
    ['1.8.5', '1.9.0', false],
  ])('%s against %s', (latest, current, newer) => {
    expect(isNewerVersion(latest, current)).toBe(newer);
  });

  it('opens the link to a newer version', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const view = show(Promise.resolve({ latest_version: '1.10.0', download_url: 'https://t.me/gibi/42' }));
    fireEvent.press(await view.findByText('Get the update'));
    expect(open).toHaveBeenCalledWith('https://t.me/gibi/42');
  });

  it.each([
    ['the newest version is installed', () => Promise.resolve({ latest_version: '1.9.0', download_url: null })],
    ['nothing is announced', () => Promise.resolve({ latest_version: null, download_url: null })],
    ['the server is older or unreachable', () => Promise.reject(new Error('404'))],
  ])('shows nothing when %s', async (_case, reply) => {
    const view = show(reply());
    await waitFor(() => expect(apiGet).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(view.queryByText('A new version is out')).toBeNull();
  });
});
