import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as RN from 'react-native';

import { darkTheme, lightTheme } from '@/theme';
import { configureApiSession } from '@/core/api/session';
import { changeLanguage } from '@/core/i18n';
import { bookingErrorLabel } from '@/features/appointments/bookingError';
import { AppError } from '@/core/api/appError';
import {
  getCenters,
  getServices,
  getSlots,
  getVisit,
  getVisits,
  saveVisit,
  searchCenterPatients,
} from '@/features/appointments/api/providerService';
import { login, logoutRemote, registerProvider, setupMfa } from '@/features/auth/api/authService';
import { env } from '@/core/config/env';
import {
  change,
  currentAccount,
  entries,
  entry,
  getSites,
  lookup,
} from '@/features/invitations/api/management';
import { readPrescription, writePrescription } from '@/features/prescriptions/api/visitPrescription';
import { getPortalProfile, getRights, updateRights } from '@/features/provider/api/portal';
import { contractErrors, installContractGateway, schemaErrors } from '@/test-utils/contractGateway';
import type { GatewayReply, GatewayRequest } from '@/test-utils/contractGateway';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import {
  assignServices,
  createPeriod,
  deleteAbsence,
  deletePeriod,
  getAbsences,
  getAssociationRights,
  getAssociationServices,
  getPeriods,
  removeService,
  saveAbsence,
  updateAssociationRights,
  updatePeriod,
} from '../api/associationService';
import type { PeriodInput } from '../api/associationService';
import { AssociationRights, AssociationSchedule } from '../components/AssociationSchedule';

const id = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const scope = { associationId: id, accountId: other };
const signal = new AbortController().signal;
const base = '/providers/associations/' + id;
const savedPeriod = {
  id: other,
  siteId: null,
  dayOfWeek: 0,
  startTime: '08:00:00',
  endTime: '12:00:00',
  effectiveFrom: '2026-01-05T00:00:00.000Z',
  effectiveTo: null,
  modes: ['f2f'],
};
const absence = {
  id: other,
  dateFrom: '2026-02-01',
  dateTo: '2026-02-02',
  allDay: false,
  timeFrom: '09:00:00',
  timeTo: '10:00:00',
};
const input: PeriodInput = {
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '12:00',
  effectiveFrom: null,
  effectiveTo: null,
  modes: ['f2f'],
};

let respond: (request: GatewayRequest) => GatewayReply = () => ({});
let gateway: ReturnType<typeof installContractGateway>;
beforeAll(() => changeLanguage('en'));
beforeEach(() => {
  jest.replaceProperty(env, 'authMode', 'live');
  respond = () => ({});
  gateway = installContractGateway(request => respond(request));
  configureApiSession({ readSession: () => ({ token: 'test', accountId: other }), onUnauthorized: () => {} });
});
afterEach(() => {
  gateway.restore();
  configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
  jest.restoreAllMocks();
});
const calls = () => gateway.requests.map(({ route, body }) => ({ route, body }));

it('sends every provider operation exactly as the Swagger documents it', async () => {
  const account = { id: other, email: 'admin@example.test', admin: true };
  const target = { centerId: id, appointmentId: other };
  const timing = {
    appointmentDate: '2026-02-01',
    startTime: '09:30',
    durationMinutes: 20,
    consultationMode: 'f2f' as const,
  };
  const medication = { name: 'Example', dosage: '', frequency: '', duration: '', instructions: '' };
  const draft = { diagnosis: '', notes: '', medications: [medication] };
  const operations: (() => Promise<unknown>)[] = [
    () =>
      login({
        identifier: account.email,
        password: 'example',
        persist: true,
        totpCode: '123456',
        secret: 'example',
      }),
    () => login({ identifier: account.email, password: 'example', persist: true }),
    () => setupMfa({ identifier: account.email, password: 'example', persist: true }),
    () => logoutRemote({ token: 'test', accountId: other, refreshToken: 'example' }),
    () =>
      registerProvider({
        email: account.email,
        phone: '+22670000000',
        countryCode: '+226',
        password: 'Long-example-1',
        firstName: 'A',
        lastName: 'B',
        countryId: id,
        providerTypeId: other,
      }),
    () => currentAccount(signal),
    () => getPortalProfile(signal),
    () => getCenters(signal),
    () => getRights(id, signal),
    () => updateRights(id, { autoApproveBookings: true }),
    () => getVisits(id, { offset: 0, date: '2026-02-01', status: 'confirmed' }, signal),
    () => getVisit(id, other, signal),
    () => getServices(id, signal),
    () => getSlots(id, '2026-02-01', other, signal, id),
    () =>
      saveVisit(id, {
        kind: 'book',
        patientId: id,
        serviceId: other,
        timing,
        amount: 1,
        associationId: id,
        isOverbooked: true,
        paymentTiming: 'post',
        notes: 'x',
      }),
    () => saveVisit(id, { kind: 'move', id: other, timing }),
    () => saveVisit(id, { kind: 'status', id: other, status: 'cancelled' }),
    () => saveVisit(id, { kind: 'details', id: other, changes: { notes: null, paymentTiming: null } }),
    () => readPrescription(target, signal),
    () => writePrescription(target, draft, null),
    () => writePrescription(target, { ...draft, notes: 'x' }, { ...draft, id, updatedAt: '' }),
    () => searchCenterPatients(id, other, 'ex', signal),
    () => getSites(account, id, signal),
    () => lookup(account, account.email),
    () => entries(account, 'invitations', 1, signal),
    () => entries(account, 'associations', 1, signal),
    () => entry(account, 'invitations', id, signal),
    () => entry(account, 'associations', id, signal),
    () => change(account, { action: 'invite', email: account.email, phone: '+22670000000', existing: true }),
    ...(['accept', 'decline', 'cancel', 'remind'] as const).map(
      action => () => change(account, { action, id }),
    ),
    () => change(account, { action: 'status', id, status: 'SUSPENDED' }),
    () => change(account, { action: 'sites', id, siteIds: [other] }),
    () => change(account, { action: 'visibility', id, visible: true, delegated: false }),
    () => getPeriods(scope, signal),
    () => createPeriod(scope, { ...input, effectiveFrom: '2026-02-01', effectiveTo: '2026-03-01' }),
    () =>
      updatePeriod(
        scope,
        { ...input, id: other, siteId: null },
        { ...input, endTime: '13:00', effectiveTo: '2026-03-01' },
      ),
    () => deletePeriod(scope, other),
    () => getAbsences(scope, signal),
    () => saveAbsence(scope, { ...absence, timeFrom: '09:00', timeTo: '10:00' }),
    () => saveAbsence(scope, { ...absence, allDay: true }, other),
    () => deleteAbsence(scope, other),
    () => getAssociationServices(scope, signal),
    () => assignServices(scope, [other]),
    () => removeService(scope, other),
    () => getAssociationRights(scope, signal),
    () => updateAssociationRights(scope, { fdCanEditCalendar: true, canPrescribe: false }),
  ];
  // Only the outgoing request matters here; empty replies are rejected later.
  await Promise.allSettled(operations.map(run => run()));
  expect(gateway.violations).toEqual([]);
  // 49 documented operations, less the refresh covered with the API client.
  const routes = new Set(
    gateway.requests.map(({ route }) => route.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '{id}')),
  );
  // The second half of an MFA enrolment only runs after a successful first half.
  expect(routes.size).toBe(48);
});

it('reports requests that leave the contract', () => {
  const schema = {
    type: 'object',
    required: ['a'],
    properties: { a: { type: 'integer', minimum: 1 }, b: { enum: ['x'] }, c: { type: 'array', minItems: 1 } },
  };
  expect(schemaErrors({ b: 'y', c: [], d: 1 }, schema)).toHaveLength(4);
  expect(schemaErrors({ a: 0 }, schema)).toEqual(['body.a is out of range']);
  expect(schemaErrors(null, schema)).toEqual(['body is null']);
  const config = { url: '/unknown', method: 'get' } as Parameters<typeof contractErrors>[0];
  expect(contractErrors(config)).toEqual(['no such operation']);
});

it('normalises dates, times and the flat rights record the gateway returns', async () => {
  respond = ({ route }) => ({
    body: route.endsWith('/rights')
      ? { canPrescribe: true, fdCanSeeCalendar: false }
      : { items: [route.endsWith('/absences') ? absence : savedPeriod] },
  });
  expect(await getPeriods(scope, signal)).toEqual([
    { ...savedPeriod, startTime: '08:00', endTime: '12:00', effectiveFrom: '2026-01-05' },
  ]);
  expect((await getAbsences(scope, signal))[0]).toMatchObject({ timeFrom: '09:00', timeTo: '10:00' });
  expect(await getAssociationRights(scope, signal)).toEqual({ canPrescribe: true, fdCanSeeCalendar: false });
  respond = () => ({ body: { rights: { associationId: id, canPrescribe: false } } });
  expect(await getRights(id, signal)).toEqual({ canPrescribe: false });
  respond = () => ({ body: { rights: { associationId: other, canPrescribe: true } } });
  await expect(getRights(id, signal)).rejects.toThrow();
  respond = () => ({ body: { canPrescribe: true } });
  expect(await getRights(id, signal)).toEqual({ canPrescribe: true });
});

it('patches only what changed and refuses invalid input before any request', async () => {
  const previous = { ...input, id: other, siteId: id };
  await updatePeriod(scope, previous, input);
  expect(gateway.requests).toHaveLength(0);
  await updatePeriod(scope, previous, { ...input, dayOfWeek: 2, modes: ['f2f', 'tel'] });
  expect(calls()).toEqual([
    { route: 'PATCH ' + base + '/availability/' + other, body: { dayOfWeek: 2, modes: ['f2f', 'tel'] } },
  ]);
  const rejected = [
    () => createPeriod(scope, { ...input, effectiveFrom: '2026-02-29' }),
    () => saveAbsence(scope, { ...absence, dateFrom: '2026-01-32', allDay: true }),
    () => createPeriod(scope, { ...input, endTime: '07:00' }),
    () => createPeriod(scope, { ...input, modes: [] }),
    () => createPeriod(scope, { ...input, effectiveFrom: '2026-02-02', effectiveTo: '2026-02-01' }),
    () => updatePeriod(scope, previous, { ...input, modes: [] }),
    () => saveAbsence(scope, { ...absence, dateTo: '2026-01-01' }),
    () => saveAbsence(scope, { ...absence, timeTo: null }),
    () => assignServices(scope, []),
    () => updateAssociationRights(scope, {}),
    () => deletePeriod(scope, '../'),
    () => getPeriods({ ...scope, accountId: 'x' }, signal),
  ];
  for (const run of rejected) await expect(run()).rejects.toThrow();
  expect(gateway.requests).toHaveLength(1);
});

it('explains documented booking refusals and stays cautious about the rest', () => {
  const failure = (code?: string) => new AppError({ kind: 'validation', message: 'x', code });
  expect(bookingErrorLabel(failure('OUTSIDE_OPERATING_HOURS'))[1]).toMatch(/closed/);
  expect(bookingErrorLabel(failure())[1]).toMatch(/Could not verify/);
  expect(bookingErrorLabel(new Error())[1]).toMatch(/Could not verify/);
});

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

it.each([320, 1024])('edits weekly hours and shows a refused consultation type at width %i', async width => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height: 760, fontScale: 1.2, scale: 2 });
  let refuse = true;
  respond = ({ route }) => {
    if (route.startsWith('GET')) return { body: { items: [savedPeriod] } };
    return refuse ? { status: 422, errorCode: 'MODE_NOT_ALLOWED' } : {};
  };
  await render(<AssociationSchedule scope={scope} canEditCalendar canConfigureServices={false} />, {
    wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light'),
  });
  const theme = width === 1024 ? darkTheme : lightTheme;
  await fireEvent(screen.getByLabelText('My Schedule'), 'layout', { nativeEvent: { layout: { width: width - 32 } } });
  expect(screen.getByRole('tab', { name: 'Hours' })).toHaveStyle({
    flexDirection: width === 320 ? 'column' : 'row',
  });
  for (const [action, backgroundColor] of [['Edit', theme.colors.primarySoft], ['Delete', theme.colors.dangerSurface]] as const) {
    const button = await screen.findByLabelText(action + ' · Sunday · 8:00 AM – 12:00 PM');
    expect(button).toHaveStyle({ width: 44, height: 44, backgroundColor });
  }
  await press('Edit · Sunday · 8:00 AM – 12:00 PM');
  await fireEvent.press(screen.getByText('Teleconsultation'));
  await press('Save');
  expect(await screen.findByText('This centre does not accept this consultation type.')).toBeOnTheScreen();
  refuse = false;
  await press('Save');
  expect(await screen.findByText('Sunday')).toBeOnTheScreen();
  expect(calls().filter(({ route }) => route.startsWith('PATCH'))[1]?.body).toEqual({
    modes: ['f2f', 'tel'],
  });
  await fireEvent.press(screen.getByRole('tab', { name: 'Services' }));
  expect(await screen.findByText(/View only/)).toBeOnTheScreen();
});

it('edits a part-day absence', async () => {
  respond = ({ route }) => ({ body: { items: route.endsWith('/absences') ? [absence] : [] } });
  await render(<AssociationSchedule scope={scope} canEditCalendar canConfigureServices />, {
    wrapper: makeWrapper(createTestContext()),
  });
  await fireEvent.press(screen.getByRole('tab', { name: 'Absences' }));
  await press('Edit · 01/02/2026 – 02/02/2026 · 9:00 AM – 10:00 AM');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'All day' }));
  await press('Save');
  await waitFor(() =>
    expect(calls()).toContainEqual({
      route: 'PATCH ' + base + '/absences/' + other,
      body: {
        accountId: other,
        dateFrom: '2026-02-01',
        dateTo: '2026-02-02',
        allDay: true,
        timeFrom: null,
        timeTo: null,
      },
    }),
  );
});

it('saves only the changed permissions, including the front desk', async () => {
  respond = () => ({ body: { canPrescribe: true, fdCanEditCalendar: false } });
  await render(<AssociationRights scope={scope} />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Front desk: edit calendar' }));
  await press('Save permissions');
  expect(await screen.findByText('Permissions saved')).toBeOnTheScreen();
  expect(calls()).toContainEqual({
    route: 'PATCH ' + base + '/rights',
    body: { accountId: other, fdCanEditCalendar: true },
  });
});

it('keeps drafts private to the editable calendar and explains missing modes', async () => {
  respond = () => ({ body: { items: [] } });
  const panel = (allowed: boolean) => (
    <AssociationSchedule scope={scope} canEditCalendar={allowed} canConfigureServices={false} />
  );
  const view = await render(panel(true), { wrapper: makeWrapper(createTestContext()) });
  await press('Add weekly hours');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'In person' }));
  expect(screen.getByText('Select at least one type.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await view.rerender(panel(false));
  expect(screen.queryByText('Save')).toBeNull();
  expect(screen.getByText(/View only/)).toBeOnTheScreen();
  await view.rerender(panel(true));
  await press('Add weekly hours');
  expect(screen.getByRole('checkbox', { name: 'In person' })).toBeChecked();
  await press('Cancel');
  expect(calls().every(row => row.route.startsWith('GET'))).toBe(true);
});

it('identifies the absence before delete, allows cancellation and deletes only on confirmation', async () => {
  let removed = false;
  respond = ({ route }) => {
    if (route.startsWith('DELETE')) {
      removed = true;
      return {};
    }
    return { body: { items: route.endsWith('/absences') && !removed ? [absence] : [] } };
  };
  await render(<AssociationSchedule scope={scope} canEditCalendar canConfigureServices />, {
    wrapper: makeWrapper(createTestContext()),
  });
  await fireEvent.press(screen.getByRole('tab', { name: 'Absences' }));
  const action = 'Delete · 01/02/2026 – 02/02/2026 · 9:00 AM – 10:00 AM';
  await press(action);
  expect(screen.getByText('Delete absence?')).toBeOnTheScreen();
  await press('Cancel');
  expect(removed).toBe(false);
  await press(action);
  await press('Confirm delete');
  expect(await screen.findByText('No planned absences')).toBeOnTheScreen();
  expect(
    calls()
      .filter(row => row.route.startsWith('DELETE'))
      .map(row => row.route),
  ).toEqual(['DELETE ' + base + '/absences/' + other]);
});

it('searches a long service list and removes only the selected assignment', async () => {
  let assigned = true;
  const services = Array.from({ length: 6 }, (_, i) => ({
    id: id.slice(0, -1) + i,
    nameFr: 'Service ' + i,
    nameEn: 'Service ' + i,
  }));
  respond = ({ route }) => {
    if (route.endsWith('/catalogue')) return { body: { families: [], services } };
    if (route.startsWith('DELETE')) {
      assigned = false;
      return {};
    }
    return { body: { items: route.endsWith('/services') && assigned ? [{ serviceId: id }] : [] } };
  };
  await render(<AssociationSchedule scope={scope} canEditCalendar canConfigureServices />, {
    wrapper: makeWrapper(createTestContext()),
  });
  await fireEvent.press(screen.getByRole('tab', { name: 'Services' }));
  const input = await screen.findByLabelText('Search');
  await fireEvent.changeText(input, 'none');
  expect(screen.getByText('No results for this search.')).toBeOnTheScreen();
  await fireEvent.changeText(input, 'SERVICE 1');
  expect(screen.queryByText('Service 2')).toBeNull();
  const option = screen.getByRole('checkbox', { name: 'Service 1' });
  expect(option).toBeChecked();
  await fireEvent.press(option);
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Service 1' })).not.toBeChecked());
  expect(assigned).toBe(false);
});

it('opens the French weekday, time and date pickers without writing a cancelled draft', async () => {
  await changeLanguage('fr');
  respond = () => ({ body: { items: [] } });
  try {
    const view = await render(<AssociationSchedule scope={scope} canEditCalendar canConfigureServices />, {
      wrapper: makeWrapper(createTestContext(), 'dark'),
    });
    await press('Ajouter une présence');
    await press('Jour, Lundi');
    await press('Dimanche');
    expect(screen.getByLabelText('Jour, Dimanche')).toBeOnTheScreen();
    await press('Début, 8:00 AM');
    await press('Terminé');
    await press('Jusqu’au (facultatif), Sans fin');
    await press('Terminé');
    await press('Retirer la date de fin');
    expect(screen.getByLabelText('Jusqu’au (facultatif), Sans fin')).toBeOnTheScreen();
    await press('Annuler');
    await fireEvent.press(screen.getByRole('tab', { name: 'Absences' }));
    await press('Ajouter une absence');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Toute la journée' }));
    await press('Fin, 12:00 PM');
    await press('Terminé');
    await press('Annuler');
    expect(calls().every(row => row.route.startsWith('GET'))).toBe(true);
    await view.unmount();
  } finally {
    await changeLanguage('en');
  }
});
