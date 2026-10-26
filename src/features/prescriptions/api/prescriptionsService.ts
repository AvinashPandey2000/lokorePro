import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';

import type { Prescription, PrescriptionKpi } from '../model';

export const prescriptionKeys = {
  all: ['prescriptions'] as const,
  list: () => [...prescriptionKeys.all, 'list'] as const,
  kpis: () => [...prescriptionKeys.all, 'kpis'] as const,
};

export const getPrescriptions = (): Promise<Prescription[]> => mockRequest(() => mockBackend.prescriptions());

export const getPrescriptionKpis = (): Promise<PrescriptionKpi[]> => mockRequest(() => mockBackend.prescriptionKpis());

/** Drafts are finished from the patient file; the client only opens one. */
export const createPrescriptionDraft = (_patientId: string | undefined): Promise<void> => mockRequest(() => undefined);
