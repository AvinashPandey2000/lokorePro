import { isAppError } from '@/core/api/appError';
import { getJson, postJson, patchJson } from '@/core/api/client';
import { providerEndpoints } from '@/core/api/endpoints';
import { invalid, list, optionalText, record, text, uuid } from '@/features/provider/api/validation';

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}
export interface PrescriptionInput {
  diagnosis: string;
  medications: Medication[];
  notes: string;
}
export interface VisitPrescription extends PrescriptionInput {
  id: string;
  updatedAt: string;
}
export interface Target {
  centerId: string;
  appointmentId: string;
}
function endpoint({ centerId, appointmentId }: Target) {
  if (!uuid(centerId) || !uuid(appointmentId)) return invalid();
  return providerEndpoints.center(centerId) + '/appointments/' + appointmentId + '/prescription';
}
function parsePrescription(value: unknown, target: Target): VisitPrescription {
  const body = record(value);
  const data = record(body.prescription ?? body);
  if (!uuid(data.id) || data.centerId !== target.centerId || data.appointmentId !== target.appointmentId)
    return invalid();
  const medications = list(data.medications).map(raw => {
    const row = record(raw);
    if (!text(row.name)) return invalid();
    return {
      name: row.name,
      dosage: optionalText(row.dosage),
      frequency: optionalText(row.frequency),
      duration: optionalText(row.duration),
      instructions: optionalText(row.instructions),
    };
  });
  if (!medications.length) return invalid();
  return {
    id: data.id,
    updatedAt: optionalText(data.updatedAt),
    diagnosis: optionalText(data.diagnosis),
    notes: optionalText(data.notes),
    medications,
  };
}
export async function readPrescription(
  target: Target,
  signal: AbortSignal,
): Promise<VisitPrescription | null> {
  try {
    return parsePrescription(await getJson(endpoint(target), undefined, { signal }), target);
  } catch (error) {
    if (isAppError(error) && error.status === 404) return null;
    throw error;
  }
}
export const validPrescription = (draft: PrescriptionInput): boolean =>
  draft.notes.length <= 2000 &&
  draft.diagnosis.length <= 2000 &&
  draft.medications.length > 0 &&
  draft.medications.every(row => text(row.name));
export async function writePrescription(
  target: Target,
  draft: PrescriptionInput,
  previous: VisitPrescription | null,
): Promise<VisitPrescription> {
  if (!validPrescription(draft)) return invalid();
  const url = endpoint(target);
  const payload = {
    ...(previous?.diagnosis !== draft.diagnosis ? { diagnosis: draft.diagnosis.trim() || null } : {}),
    ...(previous?.notes !== draft.notes ? { notes: draft.notes.trim() || null } : {}),
    ...(JSON.stringify(previous?.medications) !== JSON.stringify(draft.medications)
      ? {
          medications: draft.medications.map(m => ({
            name: m.name.trim(),
            dosage: m.dosage.trim() || null,
            frequency: m.frequency.trim() || null,
            duration: m.duration.trim() || null,
            instructions: m.instructions.trim() || null,
          })),
        }
      : {}),
  };
  if (!Object.keys(payload).length) return invalid();
  const saved = parsePrescription(await (previous ? patchJson : postJson)(url, payload), target);
  return previous && saved.id !== previous.id ? invalid() : saved;
}
