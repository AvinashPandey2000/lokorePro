import type { Href } from 'expo-router';

// Notification payloads and in-app notification rows point at a screen with a
// compact target string such as "AppointmentDetail:a3". The payload is
// untrusted input, so only known targets with a well-formed id map to a route;
// anything else resolves to null and is ignored.

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

const STATIC_TARGETS: Record<string, Href> = {
  Dashboard: '/dashboard',
  Appointments: '/appointments',
  Schedule: '/schedule',
  Patients: '/patients',
  More: '/more',
  Notifications: '/notifications',
  Centers: '/centers',
  Invitations: '/invitations',
  Profile: '/profile',
  Earnings: '/earnings',
  Settings: '/settings',
  Prescriptions: '/prescriptions',
};

export const hrefForTarget = (target: unknown): Href | null => {
  if (typeof target !== 'string' || !target) {
    return null;
  }
  const [name, id, ...rest] = target.split(':');
  if (rest.length > 0 || !name) {
    return null;
  }
  if (id === undefined) {
    return Object.hasOwn(STATIC_TARGETS, name) ? STATIC_TARGETS[name] ?? null : null;
  }
  if (!ID_PATTERN.test(id)) {
    return null;
  }
  if (name === 'AppointmentDetail') {
    return { pathname: '/appointment/[id]', params: { id } };
  }
  if (name === 'PatientDetail') {
    return { pathname: '/patient/[id]', params: { id } };
  }
  if (name === 'Prescriptions') {
    return { pathname: '/prescriptions', params: { patientId: id } };
  }
  return null;
};
