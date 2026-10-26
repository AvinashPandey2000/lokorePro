import { useMutation, useQuery } from '@tanstack/react-query';

import {
  createPrescriptionDraft,
  getPrescriptionKpis,
  getPrescriptions,
  prescriptionKeys,
} from './api/prescriptionsService';

export const usePrescriptions = () => useQuery({ queryKey: prescriptionKeys.list(), queryFn: getPrescriptions });

export const usePrescriptionKpis = () => useQuery({ queryKey: prescriptionKeys.kpis(), queryFn: getPrescriptionKpis });

export const useCreatePrescriptionDraft = () => useMutation({ mutationFn: createPrescriptionDraft });
