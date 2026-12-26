import {
  APPTS,
  ATTENTION_ITEMS,
  CENTERS,
  DASH_KPIS,
  DAY_DATE,
  DELEGATION_ROWS,
  DETAIL_TIMELINE,
  EARN_KPIS,
  EARN_ROWS,
  IDENTITY,
  INVITATIONS,
  NOTIFS,
  PATIENT_PROBLEMS,
  PATIENT_VITALS,
  PATIENTS,
  PREF_TOGGLES,
  PRESCRIPTIONS,
  PROFILE_CHECKLIST,
  PROFILE_CONTACT,
  PROFILE_DETAILS,
  PROFILE_STRENGTH,
  RX_KPIS,
  SCHED_SITES,
  SCHEDULE_BLOCKS,
  WEEK_BARS,
} from './loktore';
import type { AvailabilityInput } from '@/features/schedule/api/scheduleService';
import type { InviteBuckets, MockAppt, MockNotif, MockProfileField } from './loktore';

// A tiny in-memory stand-in for the backend, so mutations (accept an
// invitation, confirm an appointment, mark notifications read) persist for the
// session and a refetch shows the new state — exactly how the real API will
// behave. Every read returns copies so cached query data is never mutated.

export interface MockNotification extends MockNotif {
  read: boolean;
}

interface MockState {
  availability: AvailabilityInput[];
  appointments: MockAppt[];
  invitations: InviteBuckets;
  notifications: MockNotification[];
  prefs: Record<string, boolean>;
  delegations: Record<string, boolean>;
  profileDetails: MockProfileField[];
  profileContact: MockProfileField[];
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const initialState = (): MockState => ({
  availability: [],
  appointments: clone([...APPTS]),
  invitations: clone(INVITATIONS),
  notifications: NOTIFS.map((notif) => ({ ...clone(notif), read: false })),
  prefs: Object.fromEntries(PREF_TOGGLES.map((row) => [row.key, row.on])),
  delegations: Object.fromEntries(DELEGATION_ROWS.map((row) => [row.key, row.on])),
  profileDetails: clone(PROFILE_DETAILS),
  profileContact: clone(PROFILE_CONTACT),
});

let state = initialState();

/** Test hook: restores the seed data. */
export const resetMockBackend = (): void => {
  state = initialState();
};

export const mockBackend = {
  identity: () => clone(IDENTITY),

  appointments: () => clone(state.appointments),
  appointment: (id: string) => {
    const found = state.appointments.find((appt) => appt.id === id);
    return found ? clone(found) : null;
  },
  appointmentTimeline: () => clone(DETAIL_TIMELINE),
  setAppointmentStatus: (id: string, status: MockAppt['st']) => {
    const found = state.appointments.find((appt) => appt.id === id);
    if (!found) return null;
    found.st = status;
    return clone(found);
  },

  dashboard: () =>
    clone({ dayLabel: DAY_DATE, kpis: DASH_KPIS, weekBars: WEEK_BARS, attention: ATTENTION_ITEMS, profileStrength: PROFILE_STRENGTH }),

  patients: () => clone(PATIENTS),
  patient: (id: string) => {
    const found = PATIENTS.find((patient) => patient.id === id);
    return found ? clone(found) : null;
  },
  patientClinical: (id: string) =>
    clone({ problems: PATIENT_PROBLEMS[id] ?? [], vitals: PATIENT_VITALS[id] ?? [] }),

  prescriptions: () => clone(PRESCRIPTIONS),
  prescriptionKpis: () => clone(RX_KPIS),

  scheduleSites: () => clone(SCHED_SITES),
  addAvailability: (input: AvailabilityInput) => {
    state.availability.push(clone(input));
  },
  scheduleBlocks: (siteKey: string, days: string[]) => {
    const blocks = clone(SCHEDULE_BLOCKS[siteKey] ?? []);
    for (const entry of state.availability) {
      if (entry.siteKey !== siteKey) continue;
      const day = entry.when.kind === 'weekly' ? entry.when.day : days.indexOf(entry.when.date);
      const label = entry.start + '–' + entry.end;
      blocks[day]?.push({ kind: entry.kind ?? 'avail', label: [label, label] });
    }
    return blocks;
  },

  centers: () => clone(CENTERS),

  invitations: () => clone(state.invitations),
  respondToInvitation: (id: string, response: 'accepted' | 'declined') => {
    const index = state.invitations.incoming.findIndex((invite) => invite.id === id);
    if (index === -1) return null;
    const [invite] = state.invitations.incoming.splice(index, 1);
    if (!invite) return null;
    invite.state = response;
    invite.meta = response === 'accepted' ? ['Acceptée à l’instant', 'Accepted just now'] : ['Refusée à l’instant', 'Declined just now'];
    state.invitations[response].unshift(invite);
    return clone(invite);
  },

  earnings: () => clone({ kpis: EARN_KPIS, rows: EARN_ROWS }),

  settings: () =>
    clone({
      prefs: PREF_TOGGLES.map((row) => ({ ...row, on: state.prefs[row.key] ?? row.on })),
      delegations: DELEGATION_ROWS.map((row) => ({ ...row, on: state.delegations[row.key] ?? row.on })),
    }),
  setPreference: (key: string, on: boolean) => {
    state.prefs[key] = on;
  },
  setDelegation: (key: string, on: boolean) => {
    state.delegations[key] = on;
  },

  profile: () =>
    clone({
      details: state.profileDetails,
      contact: state.profileContact,
      checklist: PROFILE_CHECKLIST,
      strength: PROFILE_STRENGTH,
    }),
  updateProfile: (values: Record<string, string>) => {
    for (const field of [...state.profileDetails, ...state.profileContact]) {
      const next = values[field.key];
      if (next !== undefined) field.value = next;
    }
  },

  notifications: () => clone(state.notifications),
  markNotificationRead: (id: string) => {
    const found = state.notifications.find((notif) => notif.id === id);
    if (found) found.read = true;
  },
  markAllNotificationsRead: () => {
    state.notifications.forEach((notif) => {
      notif.read = true;
    });
  },
};
