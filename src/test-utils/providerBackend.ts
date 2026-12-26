import type { GatewayReply, GatewayRequest } from './contractGateway';

// A small stateful backend with synthetic records for the live-mode journeys.
// Replies use the shapes dev2 returns, which differ from the Swagger in places.

export const accountId = '11111111-1111-4111-8111-111111111111';
export const providerId = '22222222-2222-4222-8222-222222222222';
export const centerId = '33333333-3333-4333-8333-333333333333';
export const associationId = '44444444-4444-4444-8444-444444444444';
export const patientId = '55555555-5555-4555-8555-555555555555';
export const serviceId = '66666666-6666-4666-8666-666666666666';
export const visitId = '77777777-7777-4777-8777-777777777777';
export const oldVisitId = '88888888-8888-4888-8888-888888888888';
export const periodId = '99999999-9999-4999-8999-999999999999';
export const absenceId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const credentials = { email: 'provider@example.test', password: 'Demo@1234567' };

const center = { centerId, associationId, centerName: 'Test centre', pendingApprovalToday: 1, totalToday: 1 };
const visit = {
  id: oldVisitId,
  centerId,
  patientId,
  serviceId: null,
  patientName: 'Example Patient',
  reference: 'PAT-2026-0001',
  status: 'completed',
  appointmentDate: '2026-01-05T00:00:00.000Z',
  startTime: '08:00:00',
  durationMinutes: 20,
  consultationMode: 'f2f',
};

export function createBackend() {
  let token = 'access-1';
  let refreshes = 0;
  const visits = new Map<string, Record<string, unknown>>([[oldVisitId, visit]]);
  let prescription: Record<string, unknown> | null = null;
  let periods: Record<string, unknown>[] = [];
  let absences: Record<string, unknown>[] = [];
  let assigned: string[] = [];
  const root = '/provider/centers/' + centerId;
  const association = '/providers/associations/' + associationId;

  const routes: Record<string, (request: GatewayRequest) => GatewayReply> = {
    'POST /auth/login': ({ body }) =>
      body.totpCode === '123456'
        ? {
            body: {
              accessToken: token,
              refreshToken: 'refresh-1',
              account: { id: accountId, email: credentials.email, roles: ['HEALTHCARE_PROFESSIONAL'] },
            },
          }
        : { status: 403, errorCode: 'MFA_REQUIRED' },
    'POST /auth/refresh': ({ body }) => {
      if (body.refreshToken !== 'refresh-' + (refreshes + 1)) return { status: 401, errorCode: 'INVALID_REFRESH_TOKEN' };
      refreshes += 1;
      token = 'access-' + (refreshes + 1);
      return { body: { accessToken: token, refreshToken: 'refresh-' + (refreshes + 1) } };
    },
    'POST /auth/logout': () => ({}),
    'GET /accounts/me': () => ({
      body: { id: accountId, email: credentials.email, roles: ['HEALTHCARE_PROFESSIONAL'] },
    }),
    'GET /provider/me': () => ({
      body: {
        id: providerId,
        firstName: 'Test',
        lastName: 'Doctor',
        email: credentials.email,
        status: 'ACTIVE',
        associations: [{ associationId, centerId, status: 'ACTIVE', publicVisibility: true, calendarDelegation: 'NONE' }],
      },
    }),
    'GET /provider/me/centers': () => ({ body: { items: [center] } }),
    ['GET /provider/associations/' + associationId + '/settings']: () => ({
      body: {
        associationId,
        centerId,
        settings: [
          {
            associationId,
            siteId: null,
            canBookAppointments: true,
            canPrescribe: true,
            canEditCalendar: true,
            canConfigureServices: true,
          },
        ],
      },
    }),
    ['GET ' + root + '/appointments']: ({ params }) => {
      const items = [...visits.values()].filter(
        row =>
          (!params.date || String(row.appointmentDate).startsWith(String(params.date))) && (!params.status || row.status === params.status),
      );
      return { body: { items, total: items.length } };
    },
    ['POST ' + root + '/appointments']: ({ body }) => {
      const row = { ...visit, ...body, id: visitId, reference: 'PAT-2026-0002', status: 'to_approve', appointmentDate: body.appointmentDate + 'T00:00:00.000Z' };
      visits.set(visitId, row);
      return { status: 201, body: row };
    },
    ['GET ' + root + '/appointments/' + visitId]: () => ({ body: { ...visits.get(visitId), history: [] } }),
    ['PATCH ' + root + '/appointments/' + visitId]: ({ body }) => {
      const row = { ...visits.get(visitId), ...body };
      visits.set(visitId, row);
      return { body: row };
    },
    ['GET ' + root + '/booking-services']: () => ({
      body: {
        consultationModes: ['f2f'],
        services: [{ id: serviceId, name: 'Example service', minutes: 20, price: 5000, currency: 'XOF' }],
      },
    }),
    ['GET ' + root + '/booking-slots']: () => ({
      body: [
        { hour: 9.5, associationId, providerId, extra: false },
        { hour: 10, associationId, providerId, extra: true },
      ],
    }),
    ['GET ' + root + '/appointments/' + visitId + '/prescription']: () =>
      prescription ? { body: prescription } : { status: 404, errorCode: 'NOT_FOUND' },
    ['POST ' + root + '/appointments/' + visitId + '/prescription']: ({ body }) => {
      prescription = { ...body, id: absenceId, appointmentId: visitId, centerId, updatedAt: '2026-01-05T10:00:00Z' };
      return { status: 201, body: prescription };
    },
    ['GET ' + association + '/availability']: () => ({ body: { items: periods } }),
    ['POST ' + association + '/availability']: ({ body }) => {
      periods = [
        {
          ...body,
          id: periodId,
          startTime: body.startTime + ':00',
          endTime: body.endTime + ':00',
          effectiveFrom: body.effectiveFrom + 'T00:00:00.000Z',
        },
      ];
      return { status: 201, body: periods[0] };
    },
    ['DELETE ' + association + '/availability/' + periodId]: () => {
      periods = [];
      return {};
    },
    ['GET ' + association + '/absences']: () => ({ body: { items: absences } }),
    ['POST ' + association + '/absences']: ({ body }) => {
      absences = [{ ...body, id: absenceId }];
      return { status: 201, body: absences[0] };
    },
    ['GET ' + association + '/services/catalogue']: () => ({
      body: {
        families: [{ id: providerId, nameFr: 'Famille', nameEn: 'Family' }],
        services: [{ id: serviceId, familyId: providerId, nameFr: 'Exemple', nameEn: 'Example service', modes: ['f2f'] }],
      },
    }),
    ['GET ' + association + '/services']: () => ({
      body: { items: assigned.map(id => ({ id: periodId, associationId, siteId: null, serviceId: id, modes: ['f2f'] })) },
    }),
    ['POST ' + association + '/services']: () => {
      assigned = [serviceId];
      return { status: 201, body: { addedCount: 1 } };
    },
    ['DELETE ' + association + '/services/' + serviceId]: () => {
      assigned = [];
      return { body: { serviceId } };
    },
  };
  return {
    expireToken: () => {
      token = 'expired-on-server';
    },
    respond: (request: GatewayRequest): GatewayReply => {
      const isPublic = /\/auth\/(login|refresh)$/.test(request.route);
      if (!isPublic && request.token !== token) return { status: 401, errorCode: 'AUTH_REQUIRED' };
      return routes[request.route]?.(request) ?? { status: 404, errorCode: 'NOT_FOUND' };
    },
  };
}
