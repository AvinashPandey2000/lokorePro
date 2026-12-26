import { isAppError } from '@/core/api/appError';
import type { LocalePair } from '@/core/i18n';

/** Refusals the booking API documents, in words the doctor can act on. */
const REASONS: Record<string, LocalePair> = {
  OVERBOOKING_DISABLED: [
    'Les surréservations sont désactivées. Choisissez un créneau libre.',
    'Overbooking is disabled. Choose a regular slot.',
  ],
  OVERBOOKING_LIMIT_REACHED: [
    'La limite de surréservation du jour est atteinte. Choisissez un autre créneau.',
    'The daily overbooking limit is reached. Choose another time.',
  ],
  EQUIPMENT_UNAVAILABLE: [
    'L’équipement nécessaire n’est pas disponible à cette heure. Choisissez un autre créneau.',
    'The required equipment is unavailable at this time. Choose another time.',
  ],
  OUTSIDE_OPERATING_HOURS: [
    'Le centre est fermé à cette heure. Choisissez un autre créneau.',
    'The centre is closed at this time. Choose another time.',
  ],
};
// The booking may have been saved before the connection failed.
const UNKNOWN: LocalePair = [
  'Enregistrement impossible. Vérifiez le planning avant de réessayer.',
  'Could not verify the booking. Check the schedule before trying again.',
];

export const bookingErrorLabel = (error: unknown): LocalePair =>
  (isAppError(error) && error.code && Object.hasOwn(REASONS, error.code) ? REASONS[error.code] : undefined) ??
  UNKNOWN;

export function isSlotConflict(error: unknown): boolean {
  return isAppError(error) && Boolean(error.code && Object.hasOwn(REASONS, error.code));
}
