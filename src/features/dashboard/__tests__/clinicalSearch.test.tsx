import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { AppError } from '@/core/api/appError';
import { APPTS, PATIENTS } from '@/data/mock/loktore';
import { getJson } from '@/core/api/client';
import { changeLanguage } from '@/core/i18n';
import { getPatientPage, getVisits } from '@/features/appointments/api/providerService';
import { accountId, centerId, patientId, visitId } from '@/test-utils/providerBackend';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { findMatches } from '../clinicalSearch';
import { HomeSearch } from '../components/HomeSearch';

jest.mock('@/core/api/client', () => ({ getJson: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
const get = jest.mocked(getJson);
const day = '2026-01-10';
const time = '09:00';
const visit = {
  id: visitId,
  patientId,
  centerId,
  patientName: 'Sample Élodie',
  status: 'confirmed',
  reference: 'REF-xyz',
  appointmentDate: day,
  startTime: '10:30',
  durationMinutes: 30,
  consultationMode: 'f2f',
} as const;
const account = { id: accountId, email: 'user@example.test', roles: ['HEALTHCARE_PROFESSIONAL'] };
const field = () => screen.getByLabelText('Search patients or appointments');
const mount = () =>
  render(<HomeSearch center={centerId} day={day} time={time} />, {
    wrapper: makeWrapper(createTestContext()),
  });

beforeAll(async () => {
  await changeLanguage('en');
});
beforeEach(() => {
  jest.clearAllMocks();
  get.mockImplementation(async url =>
    url.endsWith('/accounts/me') ? account : { items: [visit], total: 1 },
  );
});

it('matches names, references and IDs, deduplicates visits and keeps family members distinct', () => {
  const family = { ...visit, id: 'dependent', familyMemberName: 'Child Example' };
  for (const term of ['ELODIE', patientId, 'ref-XYZ']) {
    expect(findMatches([visit, visit], [], term, false, day, time).appointments).toHaveLength(1);
  }
  expect(findMatches([family], [], 'child', false, day, time)).toEqual({
    patients: [],
    appointments: [family],
  });
  expect(findMatches([visit, visit], [], 'sample', false, day, time).patients).toHaveLength(1);
  expect(findMatches([visit], [], 'unmatched', false, day, time).appointments).toEqual([]);
});

it('only lists upcoming visits in time order', () => {
  const result = findMatches(
    [
      { ...visit, id: 'later', appointmentDate: '2026-01-11' },
      visit,
      { ...visit, id: 'past', startTime: '08:59' },
      { ...visit, id: 'cancelled', status: 'cancelled' },
      { ...visit, id: 'done', status: 'completed' },
      { ...visit, id: 'old', appointmentDate: '2025-01-01' },
    ],
    [],
    '',
    true,
    day,
    time,
  );
  expect(result.appointments.map(row => row.id)).toEqual([visitId, 'later']);
});

it('searches provider visits without directory access and drills into a patient', async () => {
  await mount();
  await fireEvent.changeText(field(), 's');
  expect(screen.getByText(/at least two/)).toBeOnTheScreen();
  await fireEvent.changeText(field(), 'elodie');
  await fireEvent.press(await screen.findByRole('button', { name: /View appointments/ }));
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(
      expect.stringContaining('/centers/' + centerId + '/appointments'),
      expect.objectContaining({ patientId }),
      expect.anything(),
    ),
  );
  expect(get.mock.calls.some(([url]) => url.endsWith('/patients'))).toBe(false);
  await fireEvent.press(screen.getByText('Back'));
  await fireEvent.press(await screen.findByRole('button', { name: /REF-xyz/ }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/appointment/[id]',
    params: { id: visitId, centerId },
  });
  expect(field().props.value).toBe('');
});

it('shows upcoming visits on demand and clears results on close', async () => {
  await mount();
  await fireEvent(field(), 'focus');
  await fireEvent.press(screen.getByText('Upcoming appointments'));
  expect(await screen.findByText('Sample Élodie')).toBeOnTheScreen();
  expect(get).toHaveBeenCalledWith(
    expect.stringContaining('/appointments'),
    expect.objectContaining({ dateFrom: day }),
    expect.anything(),
  );
  await fireEvent.press(screen.getByText('Close'));
  expect(screen.queryByText('Sample Élodie')).toBeNull();
});

it('searches formatted phones only with directory access and hides the number in results', async () => {
  get.mockImplementation(async url => {
    if (url.endsWith('/accounts/me')) return { ...account, roles: ['CENTER_ADMIN'] };
    if (url.endsWith('/patients'))
      return { items: [{ id: patientId, centerId, fullName: 'Directory name', phoneE164: '+22670000000' }] };
    return { items: [], total: 0 };
  });
  await mount();
  await fireEvent.changeText(field(), '+226 70-00 00 00');
  expect(await screen.findByText('Directory name')).toBeOnTheScreen();
  expect(get).toHaveBeenCalledWith(
    expect.stringContaining('/centers/' + centerId + '/patients'),
    { accountId, search: '+22670000000', limit: 50 },
    expect.anything(),
  );
  expect(screen.queryByText('+22670000000')).toBeNull();
  await fireEvent.changeText(field(), 'other');
  expect(screen.queryByText('Directory name')).toBeNull();
});

it('keeps looking beyond the first page without claiming no matches', async () => {
  get.mockImplementation(async (url, params) => {
    if (url.endsWith('/accounts/me')) return account;
    return {
      items: [params?.offset ? visit : { ...visit, id: accountId, reference: 'REF-first' }],
      total: 2,
    };
  });
  await mount();
  await fireEvent.changeText(field(), 'xyz');
  await fireEvent.press(await screen.findByText('Search more appointments'));
  expect(await screen.findByText('Sample Élodie')).toBeOnTheScreen();
  expect(get).toHaveBeenCalledWith(
    expect.stringContaining('/appointments'),
    expect.objectContaining({ offset: 1 }),
    expect.anything(),
  );
});

it('rejects mismatched patient and centre responses', async () => {
  const signal = new AbortController().signal;
  await expect(getVisits(centerId, { patientId: accountId, offset: 0 }, signal)).rejects.toThrow();
  get.mockResolvedValueOnce({ items: [{ id: patientId, centerId: accountId }] });
  await expect(getPatientPage(centerId, accountId, 'name', 1, signal)).rejects.toThrow();
});

it('opens mock profile and appointment results without using live data', async () => {
  await render(<HomeSearch mock={{ patients: PATIENTS, appointments: APPTS }} />, {
    wrapper: makeWrapper(createTestContext()),
  });
  await fireEvent.press(screen.getByLabelText(/^Open my profile/));
  expect(router.push).toHaveBeenCalledWith('/profile');
  await fireEvent.changeText(field(), 'a1');
  await fireEvent.press(screen.getByRole('button', { name: /Yasmine Alami.*08:30/ }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/appointment/[id]', params: { id: 'a1' } });
});

it('checks exact directory IDs and distinguishes missing from denied access', async () => {
  const signal = new AbortController().signal;
  const read = () => getPatientPage(centerId, accountId, patientId, 1, signal);
  get.mockResolvedValueOnce({ centerId, id: patientId, firstName: 'Example' });
  expect((await read()).items[0]?.name).toBe('Example');
  expect(get).toHaveBeenCalledWith(
    expect.stringContaining('/patients/' + patientId),
    { accountId },
    { signal },
  );
  get.mockResolvedValueOnce({ centerId, id: accountId });
  await expect(read()).rejects.toThrow();
  get.mockRejectedValueOnce(new AppError({ kind: 'notFound', status: 404, message: 'Missing' }));
  expect((await read()).items).toEqual([]);
  get.mockRejectedValueOnce(new AppError({ kind: 'forbidden', status: 403, message: 'Denied' }));
  await expect(read()).rejects.toMatchObject({ status: 403 });
});

it('retries failed visits without leaking the error or reporting an empty result', async () => {
  let failed = false;
  get.mockImplementation(async url => {
    if (url.endsWith('/accounts/me')) return account;
    if (!failed) {
      failed = true;
      throw new Error('private information');
    }
    return { items: [visit], total: 1 };
  });
  await mount();
  await fireEvent.changeText(field(), patientId);
  expect(await screen.findByText('Could not load appointments.')).toBeOnTheScreen();
  expect(screen.queryByText('private information')).toBeNull();
  expect(screen.queryByText('No results for this search.')).toBeNull();
  await fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByRole('button', { name: /REF-xyz/ })).toBeOnTheScreen();
});

it('does not send a phone search to the directory without admin access', async () => {
  await mount();
  await fireEvent.changeText(field(), '70000000');
  expect(await screen.findByText(/Phone search requires/)).toBeOnTheScreen();
  expect(get.mock.calls.some(([url]) => url.endsWith('/patients'))).toBe(false);
});
