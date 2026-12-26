import type { LocalePair } from '@/core/i18n';
import type { AssociationRight } from '@/features/schedule/api/associationService';

export const permissionLabels: Record<AssociationRight, LocalePair> = {
  autoApproveBookings: ['Confirmer automatiquement les réservations', 'Automatically confirm bookings'],
  canSeeCalendar: ['Consulter le calendrier', 'View calendar'],
  canEditCalendar: ['Modifier le calendrier', 'Edit calendar'],
  canBookAppointments: ['Planifier des rendez-vous', 'Book appointments'],
  canSeePatientRecords: ['Consulter les dossiers patients', 'View patient records'],
  canPrescribe: ['Rédiger des ordonnances', 'Write prescriptions'],
  canConfigureServices: ['Configurer les services', 'Configure services'],
  canSeeBilling: ['Consulter la facturation', 'View billing'],
  fdCanSeeCalendar: ['Accueil : consulter le calendrier', 'Front desk: view calendar'],
  fdCanEditCalendar: ['Accueil : modifier le calendrier', 'Front desk: edit calendar'],
  fdCanBookAppointments: ['Accueil : planifier des rendez-vous', 'Front desk: book appointments'],
};
