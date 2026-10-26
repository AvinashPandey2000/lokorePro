import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  appointmentKeys,
  getAppointment,
  getAppointments,
  getAppointmentTimeline,
  requestReschedule,
  startConsultation,
  updateAppointmentStatus,
} from './api/appointmentsService';
import type { Appointment } from './model';

/** Appointments change during the day (bookings, cancellations): keep them fresher than the default. */
const APPOINTMENTS_STALE_MS = 60_000;

export const useAppointments = () =>
  useQuery({ queryKey: appointmentKeys.list(), queryFn: getAppointments, staleTime: APPOINTMENTS_STALE_MS });

export const useAppointment = (id: string | undefined) =>
  useQuery({
    queryKey: appointmentKeys.detail(id ?? ''),
    queryFn: () => getAppointment(id ?? ''),
    enabled: !!id,
    staleTime: APPOINTMENTS_STALE_MS,
  });

export const useAppointmentTimeline = (id: string | undefined) =>
  useQuery({
    queryKey: appointmentKeys.timeline(id ?? ''),
    queryFn: () => getAppointmentTimeline(id ?? ''),
    enabled: !!id,
  });

export const useUpdateAppointmentStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAppointmentStatus,
    onSuccess: (updated: Appointment) => {
      queryClient.setQueryData(appointmentKeys.detail(updated.id), updated);
      queryClient.setQueryData<Appointment[]>(appointmentKeys.list(), (list) =>
        list?.map((appt) => (appt.id === updated.id ? updated : appt)),
      );
    },
  });
};

export const useRequestReschedule = () => useMutation({ mutationFn: requestReschedule });

export const useStartConsultation = () => useMutation({ mutationFn: startConsultation });
