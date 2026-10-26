import { useQuery } from '@tanstack/react-query';

import { getPatient, getPatientClinical, getPatients, patientKeys } from './api/patientsService';

export const usePatients = () => useQuery({ queryKey: patientKeys.list(), queryFn: getPatients });

export const usePatient = (id: string | undefined) =>
  useQuery({ queryKey: patientKeys.detail(id ?? ''), queryFn: () => getPatient(id ?? ''), enabled: !!id });

export const usePatientClinical = (id: string | undefined) =>
  useQuery({ queryKey: patientKeys.clinical(id ?? ''), queryFn: () => getPatientClinical(id ?? ''), enabled: !!id });
