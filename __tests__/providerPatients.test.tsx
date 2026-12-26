import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as RN from 'react-native';

import { patientSummaries } from '@/features/patients/ProviderPatients';
import { env } from '@/core/config/env';
import { changeLanguage } from '@/core/i18n';
import { queryClient } from '@/core/query/queryClient';
import { setStoredApiToken } from '@/core/storage/secureStorage';
import { installContractGateway } from '@/test-utils/contractGateway';
import {
  accountId,
  centerId,
  createBackend,
  patientId,
  oldVisitId,
  visitId,
} from '@/test-utils/providerBackend';
import { renderApp } from '@/test-utils/renderApp';

const root = 'GET /provider/centers/' + centerId + '/appointments';
const visit = {
  id: oldVisitId,
  centerId,
  patientId,
  patientName: 'Example Élodie',
  status: 'completed' as const,
  familyMemberId: null,
  familyMemberName: null,
  reference: 'TEST-A',
  appointmentDate: '2026-01-05',
  startTime: '08:00',
  durationMinutes: 20,
  consultationMode: 'f2f',
};

function connect(allowed = true) {
  const backend = createBackend();
  return installContractGateway(request => {
    if (request.route.endsWith('/settings')) return { body: { rights: { canSeePatientRecords: allowed } } };
    if (request.route === root) {
      const items = [visit, { ...visit, id: visitId, familyMemberName: 'Dependent', reference: 'FAMILY' }];
      return { body: { items, total: items.length } };
    }
    return backend.respond(request);
  });
}

beforeEach(async () => {
  jest.replaceProperty(env, 'authMode', 'live');
  await AsyncStorage.clear();
  await setStoredApiToken('access-1', accountId, 'refresh-1');
  await changeLanguage('en');
});
afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

it.each([
  [320, 568],
  [1024, 768],
])('searches scoped visits and opens a file at %i pt', async (width, height) => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height, scale: 2, fontScale: 1.3 });
  const gateway = connect();
  try {
    const app = await renderApp('/patients');
    const input = await screen.findByLabelText('Search patients');
    await screen.findByText(visit.patientName);
    await fireEvent.press(screen.getByRole('tab', { name: 'Upcoming 0' }));
    expect(screen.getByText('No upcoming confirmed appointments.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Past visits 1' }));
    expect(screen.getByText(/Last visit · 05\/01\/2026/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'All 1' }));
    await fireEvent.changeText(input, 'missing');
    expect(screen.queryByText(visit.patientName)).toBeNull();
    await fireEvent.press(screen.getByLabelText('Clear search'));
    expect(screen.getByText(visit.patientName)).toBeOnTheScreen();
    await fireEvent.changeText(input, 'elodie');
    await fireEvent.press(screen.getByText(visit.patientName));
    await waitFor(() => expect(app.getPathname()).toBe('/patient/' + patientId));
    const row = await screen.findByRole('button', { name: /TEST-A/ });
    expect(screen.queryByText(/FAMILY/)).toBeNull();
    expect(gateway.requests.some(r => r.route === root && r.params.patientId === patientId)).toBe(true);
    await fireEvent.press(row);
    await waitFor(() => expect(app.getPathname()).toBe('/appointment/' + oldVisitId));
    expect(gateway.violations).toEqual([]);
  } finally {
    gateway.restore();
  }
});

it.each([
  ['/patients', 'Patient records are restricted at this center.'],
  ['/patient/p1', 'This item is no longer available.'],
  ['/patient/' + patientId + '?centerId=' + accountId, 'This item is no longer available.'],
])('blocks unauthorized patient reads at %s', async (route, message) => {
  const gateway = connect(false);
  try {
    await renderApp(route);
    await screen.findByText(message);
    // The agenda can preload a single day. Neither the directory nor patient history may load.
    expect(gateway.requests.filter(r => r.route === root && (!r.params.date || r.params.patientId))).toEqual(
      [],
    );
  } finally {
    gateway.restore();
  }
});

it('paginates without duplicate files and clears the previous center on switch', async () => {
  const backend = createBackend();
  const gateway = installContractGateway(request => {
    if (request.route === 'GET /provider/me/centers') {
      const counts = { totalToday: 0, pendingApprovalToday: 0 };
      return {
        body: {
          items: [
            { ...counts, centerId, associationId: visitId, centerName: 'First clinic' },
            { ...counts, centerId: accountId, associationId: oldVisitId, centerName: 'Second clinic' },
          ],
        },
      };
    }
    if (request.route.endsWith('/settings')) return { body: { rights: { canSeePatientRecords: true } } };
    if (request.route === root)
      return {
        body: {
          items: request.params.offset
            ? [{ ...visit, id: visitId, patientId: accountId, patientName: 'Second example' }]
            : [visit, { ...visit, id: patientId }],
          total: 3,
        },
      };
    if (request.route === 'GET /provider/centers/' + accountId + '/appointments')
      return { body: { items: [], total: 0 } };
    return backend.respond(request);
  });
  try {
    await renderApp('/patients');
    await screen.findByText(visit.patientName);
    await fireEvent.press(await screen.findByText('Show more'));
    await screen.findByText('Second example');
    await fireEvent.changeText(screen.getByLabelText('Search patients'), 'test-a');
    await fireEvent.press(screen.getByLabelText('Active center, First clinic'));
    await fireEvent.press(await screen.findByText('Second clinic'));
    await screen.findByText('No patient for this filter.');
    expect(screen.queryByText(visit.patientName)).toBeNull();
    expect(screen.getByLabelText('Search patients').props.value).toBe('');
    expect(gateway.violations).toEqual([]);
  } finally {
    gateway.restore();
  }
});

it('selects completed and future confirmed visits independently of order and matching reference', () => {
  const rows = [
    { ...visit, status: 'confirmed' as const, startTime: '12:00' },
    { ...visit, status: 'confirmed' as const, startTime: '07:00' },
    { ...visit, status: 'cancelled' as const, startTime: '10:30' },
    { ...visit, status: 'confirmed' as const, startTime: '11:00' },
    { ...visit, startTime: '07:30' },
    { ...visit, status: 'pending' as const, startTime: '10:05' },
    { ...visit, startTime: '09:00' },
    { ...visit, startTime: '14:00' },
    { ...visit, reference: 'UNIQUE' },
  ];
  for (const visits of [rows, [...rows].reverse()]) {
    const files = patientSummaries(visits, 'unique', '2026-01-0510:00');
    expect(files).toHaveLength(1);
    expect(files[0]?.[1]).toMatchObject({ last: '2026-01-0509:00', next: '2026-01-0511:00' });
  }
});

it('shows the next confirmed time and past visit on the same file, with pending dates kept separate', async () => {
  const backend = createBackend();
  const gateway = installContractGateway(request => {
    if (request.route.endsWith('/settings')) return { body: { rights: { canSeePatientRecords: true } } };
    if (request.route === root) {
      const items = [
        visit,
        { ...visit, id: visitId, appointmentDate: '2099-02-03', status: 'confirmed', startTime: '16:15' },
        {
          ...visit,
          id: accountId,
          patientId: accountId,
          status: 'to_approve',
          patientName: 'Other example',
          appointmentDate: '2099-02-02',
        },
      ];
      return { body: { items, total: items.length } };
    }
    return backend.respond(request);
  });
  try {
    await renderApp('/patients');
    await screen.findByText(/Needs approval · 02\/02\/2099/);
    await fireEvent.press(screen.getByRole('tab', { name: 'Upcoming 1' }));
    expect(screen.getByText('Upcoming · 03/02/2099 · 4:15 PM')).toBeOnTheScreen();
    expect(screen.getByText('Last visit · 05/01/2026')).toBeOnTheScreen();
    expect(screen.queryByText('Other example')).toBeNull();
    expect(gateway.violations).toEqual([]);
  } finally {
    gateway.restore();
  }
});
