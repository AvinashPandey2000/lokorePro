import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { appointmentKeys } from '@/features/appointments/api/appointmentsService';
import { providerKeys } from '@/features/provider/api/providerService';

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
} from './api/associationService';
import type {
  Absence,
  AbsenceInput,
  AssociationRights,
  Period,
  PeriodInput,
  Scope,
} from './api/associationService';
import { scheduleKeys } from './api/scheduleService';

const scopeKey = ({ associationId, accountId }: Scope) => [
  ...scheduleKeys.all,
  'association',
  associationId,
  accountId,
];

export const useCalendarEntries = (scope: Scope, hours: boolean) =>
  useQuery<(Period | Absence)[]>({
    queryKey: [...scopeKey(scope), hours ? 'periods' : 'absences'],
    queryFn: ({ signal }) => (hours ? getPeriods(scope, signal) : getAbsences(scope, signal)),
  });
export const useAssociationServices = (scope: Scope) =>
  useQuery({
    queryKey: [...scopeKey(scope), 'services'],
    queryFn: ({ signal }) => getAssociationServices(scope, signal),
  });
export const useAssociationRights = (scope: Scope) =>
  useQuery({
    queryKey: [...scopeKey(scope), 'rights'],
    queryFn: ({ signal }) => getAssociationRights(scope, signal),
  });

export type ScheduleChange =
  | { kind: 'createPeriod'; input: PeriodInput }
  | { kind: 'updatePeriod'; previous: Period; input: PeriodInput }
  | { kind: 'deletePeriod'; id: string }
  | { kind: 'saveAbsence'; id?: string; input: AbsenceInput }
  | { kind: 'deleteAbsence'; id: string }
  | { kind: 'assignService'; id: string }
  | { kind: 'removeService'; id: string }
  | { kind: 'rights'; changes: AssociationRights };

function applyChange(scope: Scope, change: ScheduleChange): Promise<void> {
  switch (change.kind) {
    case 'createPeriod':
      return createPeriod(scope, change.input);
    case 'updatePeriod':
      return updatePeriod(scope, change.previous, change.input);
    case 'deletePeriod':
      return deletePeriod(scope, change.id);
    case 'saveAbsence':
      return saveAbsence(scope, change.input, change.id);
    case 'deleteAbsence':
      return deleteAbsence(scope, change.id);
    case 'assignService':
      return assignServices(scope, [change.id]);
    case 'removeService':
      return removeService(scope, change.id);
    case 'rights':
      return updateAssociationRights(scope, change.changes);
  }
}

export function useScheduleChange(scope: Scope) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: ScheduleChange) => applyChange(scope, change),
    retry: false,
    // Settled, not success: a timed-out write may still have been saved.
    // Hours, absences and services decide the bookable slots and services.
    onSettled: (_data, _error, change) =>
      Promise.all(
        [scopeKey(scope), change.kind === 'rights' ? providerKeys.all : appointmentKeys.all].map(queryKey =>
          client.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
