import type { MockPatient, MockPatientProblem, MockPatientVital } from '@/data/mock/loktore';

export type Patient = MockPatient;
export type PatientProblem = MockPatientProblem;
export type PatientVital = MockPatientVital;

export interface PatientClinical {
  problems: PatientProblem[];
  vitals: PatientVital[];
}

/** Matches the name, and the visit reason when `reasonOf` is given (localised by the caller). */
export const filterPatients = (patients: readonly Patient[], query: string, reasonOf?: (patient: Patient) => string): Patient[] => {
  const q = query.trim().toLowerCase();
  return q
    ? patients.filter(
        (patient) => patient.name.toLowerCase().includes(q) || (reasonOf ? reasonOf(patient).toLowerCase().includes(q) : false),
      )
    : [...patients];
};

/** The mock data links appointments to patients by name; the API will send an id. */
export const findPatientByName = (patients: readonly Patient[] | undefined, name: string): Patient | undefined =>
  patients?.find((patient) => patient.name === name);
