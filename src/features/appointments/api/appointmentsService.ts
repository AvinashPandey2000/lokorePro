import { env } from '@/core/config/env';
import { mockNotFound, mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';

import type { Appointment, AppointmentStatus } from '../model';

export const appointmentKeys = {
  all: ['appointments'] as const,
  list: () => [...appointmentKeys.all, 'list'] as const,
  detail: (id: string) => [...appointmentKeys.all, 'detail', id] as const,
  timeline: (id: string) => [...appointmentKeys.all, 'timeline', id] as const,
};

export const getAppointments = (): Promise<Appointment[]> =>
  env.authMode === 'live' ? Promise.resolve([]) : mockRequest(() => mockBackend.appointments());

export const getAppointment = (id: string): Promise<Appointment> =>
  mockRequest(() => {
    const appointment = mockBackend.appointment(id);
    if (!appointment) throw mockNotFound('Appointment');
    return appointment;
  });

export const getAppointmentTimeline = (_id: string) => mockRequest(() => mockBackend.appointmentTimeline());

export const updateAppointmentStatus = ({ id, status }: { id: string; status: AppointmentStatus }): Promise<Appointment> =>
  mockRequest(() => {
    const updated = mockBackend.setAppointmentStatus(id, status);
    if (!updated) throw mockNotFound('Appointment');
    return updated;
  });

/** Proposing new slots is handled server-side; the client only requests it. */
export const requestReschedule = (_id: string): Promise<void> => mockRequest(() => undefined);

export const startConsultation = (_id: string): Promise<void> => mockRequest(() => undefined);
