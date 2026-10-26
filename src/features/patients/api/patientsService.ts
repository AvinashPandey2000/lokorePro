import { mockNotFound, mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';

import type { Patient, PatientClinical } from '../model';

export const patientKeys = {
  all: ['patients'] as const,
  list: () => [...patientKeys.all, 'list'] as const,
  detail: (id: string) => [...patientKeys.all, 'detail', id] as const,
  clinical: (id: string) => [...patientKeys.all, 'clinical', id] as const,
};

export const getPatients = (): Promise<Patient[]> => mockRequest(() => mockBackend.patients());

export const getPatient = (id: string): Promise<Patient> =>
  mockRequest(() => {
    const patient = mockBackend.patient(id);
    if (!patient) throw mockNotFound('Patient');
    return patient;
  });

export const getPatientClinical = (id: string): Promise<PatientClinical> =>
  mockRequest(() => mockBackend.patientClinical(id));
