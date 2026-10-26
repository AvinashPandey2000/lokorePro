import type { BadgeTone } from '@/components/Badge';
import type { IconName } from '@/components/Icon';
import type { LocalePair } from '@/core/i18n';
import type { MockPrescription, RxStatus } from '@/data/mock/loktore';

export type Prescription = MockPrescription;
export type PrescriptionStatus = RxStatus;

export interface PrescriptionKpi {
  label: LocalePair;
  value: string;
  icon: IconName;
}

export const PRESCRIPTION_STATUS: Record<PrescriptionStatus, { label: LocalePair; tone: BadgeTone }> = {
  published: { label: ['Publiée au patient', 'Published to patient'], tone: 'success' },
  signed: { label: ['Signée', 'Signed'], tone: 'warning' },
  draft: { label: ['Brouillon', 'Draft'], tone: 'neutral' },
};

export type PrescriptionFilter = 'all' | PrescriptionStatus;

export const PRESCRIPTION_FILTERS: readonly PrescriptionFilter[] = ['all', 'published', 'signed', 'draft'];

export const filterPrescriptions = (
  prescriptions: readonly Prescription[],
  { filter, query }: { filter: PrescriptionFilter; query: string },
): Prescription[] => {
  const q = query.trim().toLowerCase();
  return prescriptions.filter(
    (rx) => (filter === 'all' || rx.status === filter) && (!q || rx.patient.toLowerCase().includes(q)),
  );
};

export const countPrescriptions = (prescriptions: readonly Prescription[], filter: PrescriptionFilter): number =>
  filter === 'all' ? prescriptions.length : prescriptions.filter((rx) => rx.status === filter).length;
