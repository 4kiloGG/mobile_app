import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import AdminCourseOverview from '@/app/(main)/(admin)/courses/(course)/overview';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { listCourseRuns } from '@/services/course-runs';
import { createCourseOffering, getCourseOfferings, updateCourseOffering } from '@/services/courses';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'tok', user: { role: 'course_manager' } }) }));
jest.mock('@/contexts/AdminCourseContext', () => ({ useAdminCourse: () => ({ courseId: 'c-1' }) }));
jest.mock('@/services/course-runs', () => ({ listCourseRuns: jest.fn() }));
jest.mock('@/services/courses', () => ({
  getCourseOfferings: jest.fn(),
  createCourseOffering: jest.fn(),
  updateCourseOffering: jest.fn(),
}));

const run = (id: string, batch_year: number | null, status = 'open') => ({
  id, course_id: 'c-1', ec_year: 2019, batch_year, status, spans_full_year: false,
});
const evening = {
  id: 'off-1', course_id: 'c-1', run_id: 'r-2017', label: 'Evening Group', cohort: null,
  meeting_day: 'friday', meeting_time: '18:30:00', timezone: 'Africa/Addis_Ababa',
  attendance_window_minutes: 45, release_offset_minutes: 15, total_weeks: 3,
};

function chooseTuesdayAtTwo(view: ReturnType<typeof render>) {
  fireEvent.press(view.getByText('Tue'));
  fireEvent.changeText(view.getByLabelText('Time, 24-hour clock (HH:MM)'), '14:00');
}

async function overview(offerings: any[], runs: any[]) {
  jest.mocked(getCourseOfferings).mockResolvedValue(offerings as any);
  jest.mocked(listCourseRuns).mockResolvedValue(runs as any);
  const view = render(<ThemeProvider><AdminCourseOverview /></ThemeProvider>);
  await waitFor(() => expect(view.queryByLabelText('Loading')).toBeNull());
  return view;
}

describe('course offerings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(createCourseOffering).mockResolvedValue({} as any);
    jest.mocked(updateCourseOffering).mockResolvedValue({} as any);
  });

  it('asks which run a new offering is for when there are several', async () => {
    const view = await overview([], [run('r-2017', 2017), run('r-2018', 2018), run('r-old', 2016, 'completed')]);
    fireEvent.press(view.getByText('+ New Offering'));

    expect(view.queryByText('2019 E.C. · Batch 2016')).toBeNull();
    fireEvent.press(view.getByText('Create offering'));
    expect(view.getByText('Choose who this offering is for.')).toBeTruthy();
    expect(createCourseOffering).not.toHaveBeenCalled();

    fireEvent.press(view.getByText('2019 E.C. · Batch 2018'));
    chooseTuesdayAtTwo(view);
    fireEvent.press(view.getByText('Create offering'));
    await waitFor(() => expect(createCourseOffering).toHaveBeenCalledWith('tok', expect.objectContaining({ run_id: 'r-2018' })));
  });

  it('uses the only run without asking', async () => {
    const view = await overview([], [run('r-2018', 2018)]);
    fireEvent.press(view.getByText('+ New Offering'));
    chooseTuesdayAtTwo(view);
    fireEvent.press(view.getByText('Create offering'));
    await waitFor(() => expect(createCourseOffering).toHaveBeenCalledWith('tok', expect.objectContaining({ run_id: 'r-2018' })));
  });

  it('asks for the day and the time instead of assuming them', async () => {
    const view = await overview([], [run('r-2018', 2018)]);
    fireEvent.press(view.getByText('+ New Offering'));
    fireEvent.press(view.getByText('Create offering'));
    expect(view.getByText('Choose the meeting day.')).toBeTruthy();

    fireEvent.press(view.getByText('Tue'));
    fireEvent.press(view.getByText('Create offering'));
    expect(view.getByText(/Write the time as HH:MM/)).toBeTruthy();
    expect(createCourseOffering).not.toHaveBeenCalled();
  });

  it('says that without a run the offering is for every batch', async () => {
    const view = await overview([], []);
    fireEvent.press(view.getByText('+ New Offering'));
    expect(view.getByText(/open to every batch/)).toBeTruthy();
  });

  it('opens an offering with its own schedule, so saving changes only what was edited', async () => {
    const view = await overview([evening], [run('r-2017', 2017)]);
    expect(view.getByText('2019 E.C. · Batch 2017')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Edit offering Evening Group'));

    fireEvent.changeText(view.getByDisplayValue('Evening Group'), 'Night Group');
    fireEvent.press(view.getByText('Save'));

    await waitFor(() => expect(updateCourseOffering).toHaveBeenCalled());
    expect(jest.mocked(updateCourseOffering).mock.calls[0]).toEqual(['tok', 'off-1', expect.objectContaining({
      label: 'Night Group', meeting_day: 'friday', meeting_time: '18:30', attendance_window_minutes: 45, release_offset_minutes: 15,
    })]);
  });

  it('keeps the form open and shows why saving failed', async () => {
    jest.mocked(createCourseOffering).mockRejectedValue(new Error('Server says no'));
    const view = await overview([], [run('r-2018', 2018)]);
    fireEvent.press(view.getByText('+ New Offering'));
    chooseTuesdayAtTwo(view);
    fireEvent.press(view.getByText('Create offering'));
    await waitFor(() => expect(view.getByText('Server says no')).toBeTruthy());
  });
});
