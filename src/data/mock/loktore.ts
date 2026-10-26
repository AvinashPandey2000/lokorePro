// Loktoré provider mobile — UI-only mock data.
// Ported from the manager's `Loktore Professional Portal.dc.html` design
// (the provider web portal). Strings shown to the user are `[fr, en]` pairs
// resolved by `useLocale().pick`. No API calls yet — this exists so the full
// provider flow can be reviewed end to end and swapped for real endpoints later.
// Only feature services (src/features/*/api) read this file; screens never do.

import type { LocalePair } from '@/core/i18n';

// IDENTITY

export interface ProviderIdentity {
  userName: string;
  userMail: string;
  phone: string;
  initials: string;
  specialty: LocalePair;
  experience: LocalePair;
  councilId: string;
  orgLabel: string;
  sitesLabel: LocalePair;
  portalTag: string;
  heroLine: LocalePair;
}

export const IDENTITY: ProviderIdentity = {
  userName: 'Dr. Amina Khalil',
  userMail: 'a.khalil@loktore.pro',
  phone: '+225 07 11 22 33',
  initials: 'AK',
  specialty: ['Cardiologie', 'Cardiology'],
  experience: ["12 ans d'expérience", '12 years experience'],
  councilId: 'ORD-CI-44120',
  orgLabel: 'Clinique Atlas',
  sitesLabel: ['Cocody · Marcory', 'Cocody · Marcory'],
  portalTag: 'PRO',
  heroLine: [
    'Votre journée de soins, sur un écran.',
    'Your care day, on one screen.',
  ],
};

// APPOINTMENTS

export type ApptStatus = 'pending' | 'confirmed' | 'done' | 'cancelled';
export type ApptType = 'inperson' | 'tele' | 'home';

export interface MockAppt {
  id: string;
  /** 0 = Monday … 6 = Sunday, for the week views. */
  day: number;
  time: string;
  dur: string;
  name: string;
  ini: string;
  /** Reason / act — shown as the appointment subtitle. */
  act: LocalePair;
  pro: string;
  site: string;
  type: ApptType;
  st: ApptStatus;
  ins: LocalePair;
  price: string;
}

/** status → label pair + green-system badge tone. */
export const APPT_STATUS: Record<
  ApptStatus,
  { label: LocalePair; tone: 'warning' | 'success' | 'info' | 'error' }
> = {
  pending: { label: ['À confirmer', 'Pending'], tone: 'warning' },
  confirmed: { label: ['Confirmé', 'Confirmed'], tone: 'success' },
  done: { label: ['Réalisé', 'Completed'], tone: 'info' },
  cancelled: { label: ['Annulé', 'Cancelled'], tone: 'error' },
};

/** appointment type → label pair + badge tone. */
export const APPT_TYPE: Record<
  ApptType,
  { label: LocalePair; tone: 'info' | 'brand' | 'warning' }
> = {
  inperson: { label: ['En présentiel', 'In-person'], tone: 'info' },
  tele: { label: ['Vidéo', 'Video'], tone: 'brand' },
  home: { label: ['À domicile', 'Home'], tone: 'warning' },
};

export const APPTS: readonly [MockAppt, ...MockAppt[]] = [
  { id: 'a1', day: 0, time: '08:30', dur: '30 min', name: 'Yasmine Alami', ini: 'YA', act: ['Suivi hypertension', 'Hypertension follow-up'], pro: 'Dr. Khalil', site: 'Cocody', type: 'inperson', st: 'confirmed', ins: ['CNAM · tiers payant', 'CNAM · direct billing'], price: '25 000 F' },
  { id: 'a2', day: 0, time: '09:15', dur: '30 min', name: 'Marc Dubois', ini: 'MD', act: ['Lecture ECG', 'ECG review'], pro: 'Dr. Khalil', site: 'Cocody', type: 'tele', st: 'confirmed', ins: ['Sans assurance', 'No insurance'], price: '40 000 F' },
  { id: 'a3', day: 0, time: '10:30', dur: '45 min', name: 'Fatou Diallo', ini: 'FD', act: ['Consultation', 'Consultation'], pro: 'Dr. Khalil', site: 'Cocody', type: 'inperson', st: 'pending', ins: ['Ascoma · 80 %', 'Ascoma · 80%'], price: '25 000 F' },
  { id: 'a4', day: 1, time: '11:15', dur: '30 min', name: 'Karim Sefiani', ini: 'KS', act: ['Douleur thoracique', 'Chest pain'], pro: 'Dr. Khalil', site: 'Marcory', type: 'inperson', st: 'confirmed', ins: ['CNAM · tiers payant', 'CNAM · direct billing'], price: '25 000 F' },
  { id: 'a5', day: 1, time: '14:00', dur: '45 min', name: 'Nadia Cherif', ini: 'NC', act: ['Échocardiographie', 'Echocardiogram'], pro: 'Dr. Khalil', site: 'Cocody', type: 'inperson', st: 'confirmed', ins: ['Sunu Santé · 70 %', 'Sunu Santé · 70%'], price: '60 000 F' },
  { id: 'a6', day: 2, time: '15:30', dur: '30 min', name: 'Hugo Martin', ini: 'HM', act: ['Téléconsultation', 'Teleconsultation'], pro: 'Dr. Khalil', site: 'Cocody', type: 'tele', st: 'confirmed', ins: ['Sans assurance', 'No insurance'], price: '20 000 F' },
  { id: 'a7', day: 3, time: '16:15', dur: '30 min', name: 'Sara Idrissi', ini: 'SI', act: ['Suivi', 'Follow-up'], pro: 'Dr. Khalil', site: 'Marcory', type: 'inperson', st: 'pending', ins: ['CNAM · tiers payant', 'CNAM · direct billing'], price: '25 000 F' },
  { id: 'a8', day: 4, time: '09:00', dur: '30 min', name: 'Leïla Bennani', ini: 'LB', act: ['Consultation', 'Consultation'], pro: 'Dr. Khalil', site: 'Cocody', type: 'inperson', st: 'cancelled', ins: ['Ascoma · 80 %', 'Ascoma · 80%'], price: '25 000 F' },
];

/** appointment detail timeline (AppointmentDetail screen). */
export const DETAIL_TIMELINE: {
  label: LocalePair;
  at: string;
  tone: 'info' | 'success' | 'warning';
}[] = [
  { label: ['Créé par le patient (en ligne)', 'Created by patient (online)'], at: '02/08 · 18:42', tone: 'info' },
  { label: ['Rappel SMS envoyé', 'SMS reminder sent'], at: '03/08 · 07:00', tone: 'success' },
  { label: ['En attente de confirmation', 'Awaiting confirmation'], at: '03/08 · 07:01', tone: 'warning' },
];

// DASHBOARD

export interface MockKpi {
  label: LocalePair;
  value: string;
  delta: string;
  up: boolean;
  icon: 'calendarCheck' | 'calendarWeek' | 'patientGroup' | 'ratingStar' | 'stethoscope' | 'clock';
  tone: 'brand' | 'accent' | 'info' | 'warning';
}

export const DASH_KPIS: MockKpi[] = [
  { label: ["Rendez-vous aujourd'hui", "Today's appointments"], value: '6', delta: '+2', up: true, icon: 'calendarCheck', tone: 'brand' },
  { label: ['Consultations réalisées', 'Consultations done'], value: '0', delta: '', up: true, icon: 'stethoscope', tone: 'info' },
  { label: ["En salle d'attente", 'In waiting room'], value: '2', delta: '11 min', up: true, icon: 'clock', tone: 'accent' },
  { label: ['Cette semaine', 'This week'], value: '34', delta: '+12%', up: true, icon: 'calendarWeek', tone: 'warning' },
];

/** Weekly appointment counts, Mon→Sun (Dashboard "This week at a glance"). */
export const WEEK_BARS: { label: LocalePair; value: number }[] = [
  { label: ['Lun', 'Mon'], value: 6 },
  { label: ['Mar', 'Tue'], value: 8 },
  { label: ['Mer', 'Wed'], value: 5 },
  { label: ['Jeu', 'Thu'], value: 7 },
  { label: ['Ven', 'Fri'], value: 4 },
  { label: ['Sam', 'Sat'], value: 2 },
  { label: ['Dim', 'Sun'], value: 0 },
];

/** Profile-strength percentage, shared by Dashboard + Profile. */
export const PROFILE_STRENGTH = 78;

// PATIENTS

export interface MockPatient {
  id: string;
  ini: string;
  name: string;
  /** e.g. "F · 54". */
  meta: string;
  lastVisit: LocalePair;
  reason: LocalePair;
  visits: string;
  phone: string;
  site: string;
  ins: LocalePair;
  allergy?: LocalePair;
}

export const PATIENTS: MockPatient[] = [
  { id: 'p1', ini: 'YA', name: 'Yasmine Alami', meta: 'F · 54', lastVisit: ["Aujourd'hui", 'Today'], reason: ['Hypertension', 'Hypertension'], visits: '8', phone: '+225 07 12 34 01', site: 'Cocody', ins: ['CNAM · tiers payant', 'CNAM · direct billing'], allergy: ['Pénicilline (réaction cutanée, 2019)', 'Penicillin (skin reaction, 2019)'] },
  { id: 'p2', ini: 'MD', name: 'Marc Dubois', meta: 'M · 61', lastVisit: ["Aujourd'hui", 'Today'], reason: ['Arythmie', 'Arrhythmia'], visits: '12', phone: '+225 07 12 34 02', site: 'Cocody', ins: ['Sans assurance', 'No insurance'] },
  { id: 'p3', ini: 'FD', name: 'Fatou Diallo', meta: 'F · 39', lastVisit: ['Il y a 2 jours', '2 days ago'], reason: ['Consultation', 'Consultation'], visits: '3', phone: '+225 07 12 34 03', site: 'Cocody', ins: ['Ascoma · 80 %', 'Ascoma · 80%'] },
  { id: 'p4', ini: 'KS', name: 'Karim Sefiani', meta: 'M · 47', lastVisit: ['Hier', 'Yesterday'], reason: ['Douleur thoracique', 'Chest pain'], visits: '5', phone: '+225 07 12 34 04', site: 'Marcory', ins: ['CNAM · tiers payant', 'CNAM · direct billing'] },
  { id: 'p5', ini: 'NC', name: 'Nadia Cherif', meta: 'F · 58', lastVisit: ['Il y a 1 semaine', '1 week ago'], reason: ['Échocardiographie', 'Echocardiogram'], visits: '9', phone: '+225 07 12 34 05', site: 'Cocody', ins: ['Sunu Santé · 70 %', 'Sunu Santé · 70%'], allergy: ['Aspirine', 'Aspirin'] },
  { id: 'p6', ini: 'HM', name: 'Hugo Martin', meta: 'M · 44', lastVisit: ['Il y a 2 semaines', '2 weeks ago'], reason: ['Téléconsultation', 'Teleconsult'], visits: '2', phone: '+225 07 12 34 06', site: 'Cocody', ins: ['Sans assurance', 'No insurance'] },
];

export const patientByName = (name: string): MockPatient | undefined =>
  PATIENTS.find(p => p.name === name);

export const patientById = (id: string): MockPatient | undefined =>
  PATIENTS.find(p => p.id === id);

export interface MockPatientProblem {
  label: LocalePair;
  since: LocalePair;
  active: boolean;
}

export const PATIENT_PROBLEMS: Record<string, MockPatientProblem[]> = {
  p1: [
    { label: ['Hypertension artérielle', 'Arterial hypertension'], since: ['Depuis 2018', 'Since 2018'], active: true },
    { label: ['Surpoids', 'Overweight'], since: ['Depuis 2022', 'Since 2022'], active: true },
  ],
  p2: [
    { label: ['Arythmie', 'Arrhythmia'], since: ['Depuis 2020', 'Since 2020'], active: true },
  ],
  p3: [
    { label: ['Suivi de grossesse', 'Pregnancy follow-up'], since: ['Depuis juin 2026', 'Since Jun 2026'], active: true },
  ],
  p4: [
    { label: ['Douleur thoracique à explorer', 'Chest pain under investigation'], since: ['Depuis août 2026', 'Since Aug 2026'], active: true },
  ],
  p5: [
    { label: ['Insuffisance cardiaque', 'Heart failure'], since: ['Depuis 2019', 'Since 2019'], active: true },
    { label: ['Diabète type 2', 'Type 2 diabetes'], since: ['Depuis 2016', 'Since 2016'], active: true },
  ],
  p6: [
    { label: ['Palpitations', 'Palpitations'], since: ['Depuis 2026', 'Since 2026'], active: true },
  ],
};

export interface MockPatientVital {
  label: LocalePair;
  value: string;
}

export const PATIENT_VITALS: Record<string, MockPatientVital[]> = {
  p1: [
    { label: ['Taille', 'Height'], value: '164 cm' },
    { label: ['Poids', 'Weight'], value: '78 kg' },
    { label: ['IMC', 'BMI'], value: '29,0' },
    { label: ['TA', 'BP'], value: '148/92' },
  ],
  p2: [
    { label: ['Taille', 'Height'], value: '178 cm' },
    { label: ['Poids', 'Weight'], value: '82 kg' },
    { label: ['IMC', 'BMI'], value: '25,9' },
    { label: ['FC', 'HR'], value: '96' },
  ],
};

export interface MockAttention {
  id: string;
  count: string;
  title: LocalePair;
  desc: LocalePair;
  tone: 'error' | 'warning' | 'info';
  target: string;
  icon: 'calendar' | 'clock' | 'activity' | 'clipboard' | 'shield';
}

export const ATTENTION_ITEMS: MockAttention[] = [
  { id: 'at1', count: '3', title: ['Rendez-vous à confirmer', 'Appointments to confirm'], desc: ['Confirmation manuelle activée sur ce site', 'Manual confirmation is on at this site'], tone: 'error', target: 'Appointments', icon: 'calendar' },
  { id: 'at2', count: '2', title: ['Invitations reçues', 'Invitations received'], desc: ['Dont 1 expire dans moins de 48 h', '1 expires in less than 48 h'], tone: 'warning', target: 'Invitations', icon: 'activity' },
  { id: 'at3', count: '1', title: ['Délégation qui expire', 'Delegation expiring'], desc: ['Clinique Atlas · expire dans 36 h', 'Clinique Atlas · expires in 36 h'], tone: 'warning', target: 'Settings', icon: 'shield' },
  { id: 'at4', count: '1', title: ['Ordonnance brouillon', 'Draft prescription'], desc: ['Traoré Ibrahim · à reprendre', 'Ibrahim Traoré · pick up where you left'], tone: 'info', target: 'Prescriptions', icon: 'clipboard' },
];

export type RxStatus = 'published' | 'signed' | 'draft';

export interface MockPrescription {
  id: string;
  patientId: string;
  patient: string;
  ini: string;
  date: string;
  summary: LocalePair;
  site: string;
  status: RxStatus;
}

export const RX_STATUS: Record<
  RxStatus,
  { label: LocalePair; tone: 'success' | 'warning' | 'neutral' }
> = {
  published: { label: ['Publiée au patient', 'Published to patient'], tone: 'success' },
  signed: { label: ['Signée', 'Signed'], tone: 'warning' },
  draft: { label: ['Brouillon', 'Draft'], tone: 'neutral' },
};

export const PRESCRIPTIONS: MockPrescription[] = [
  { id: 'rx1', patientId: 'p1', patient: 'Yasmine Alami', ini: 'YA', date: '03/08/2026', summary: ['3 médicaments · 1 biologie', '3 medicines · 1 lab'], site: 'Cocody', status: 'published' },
  { id: 'rx2', patientId: 'p5', patient: 'Nadia Cherif', ini: 'NC', date: '03/08/2026', summary: ['2 médicaments', '2 medicines'], site: 'Cocody', status: 'published' },
  { id: 'rx3', patientId: 'p2', patient: 'Marc Dubois', ini: 'MD', date: '03/08/2026', summary: ['1 imagerie', '1 imaging'], site: 'Cocody', status: 'signed' },
  { id: 'rx4', patientId: 'p4', patient: 'Karim Sefiani', ini: 'KS', date: '02/08/2026', summary: ['Aucune ligne', 'No lines'], site: 'Marcory', status: 'draft' },
];

export const RX_KPIS: { label: LocalePair; value: string; icon: 'clipboard' | 'check' | 'edit' | 'fileText' }[] = [
  { label: ['Ce mois', 'This month'], value: '34', icon: 'clipboard' },
  { label: ['Publiées', 'Published'], value: '29', icon: 'check' },
  { label: ['Signées', 'Signed'], value: '4', icon: 'fileText' },
  { label: ['Brouillons', 'Drafts'], value: '1', icon: 'edit' },
];

// SCHEDULE

export interface SchedSite {
  key: string;
  label: string;
}

export const SCHED_SITES: SchedSite[] = [
  { key: 'cocody', label: 'Atlas — Cocody' },
  { key: 'marcory', label: 'Atlas — Marcory' },
];

/** provider site names used by the appointment views. */
export const SITES: string[] = ['Cocody', 'Marcory'];

export type BlockKind = 'avail' | 'break' | 'blocked';

export interface SchedBlock {
  kind: BlockKind;
  label: LocalePair;
}

/** site key → 7 days (Mon→Sun) of schedule blocks. */
export const SCHEDULE_BLOCKS: Record<string, SchedBlock[][]> = {
  cocody: [
    [{ kind: 'avail', label: ['09:00–13:00', '09:00–13:00'] }, { kind: 'break', label: ['13:00–14:00', '13:00–14:00'] }, { kind: 'avail', label: ['14:00–18:00', '14:00–18:00'] }],
    [{ kind: 'avail', label: ['09:00–13:00', '09:00–13:00'] }, { kind: 'avail', label: ['14:00–17:00', '14:00–17:00'] }],
    [{ kind: 'avail', label: ['09:00–12:00', '09:00–12:00'] }, { kind: 'blocked', label: ['Formation', 'Training'] }],
    [{ kind: 'avail', label: ['09:00–13:00', '09:00–13:00'] }, { kind: 'break', label: ['13:00–14:00', '13:00–14:00'] }, { kind: 'avail', label: ['14:00–18:00', '14:00–18:00'] }],
    [{ kind: 'avail', label: ['09:00–13:00', '09:00–13:00'] }],
    [],
    [],
  ],
  marcory: [
    [],
    [{ kind: 'avail', label: ['10:00–14:00', '10:00–14:00'] }],
    [],
    [{ kind: 'avail', label: ['14:00–18:00', '14:00–18:00'] }],
    [{ kind: 'avail', label: ['09:00–13:00', '09:00–13:00'] }, { kind: 'break', label: ['Déjeuner', 'Lunch'] }],
    [{ kind: 'avail', label: ['09:00–12:00', '09:00–12:00'] }],
    [],
  ],
};

/** Quick-action rows on the Schedule screen. */
export const SCHED_QUICK_ACTIONS: {
  key: 'avail' | 'break' | 'block';
  label: LocalePair;
  icon: 'plus' | 'clock' | 'shield';
}[] = [
  { key: 'avail', label: ['Ajouter une disponibilité', 'Add availability'], icon: 'plus' },
  { key: 'break', label: ['Planifier une pause', 'Schedule a break'], icon: 'clock' },
  { key: 'block', label: ['Bloquer du temps', 'Block time off'], icon: 'shield' },
];

// CENTERS

export interface MockCenter {
  id: string;
  name: string;
  location: LocalePair;
  sites: LocalePair;
  visible: boolean;
  status: 'active' | 'pending';
  since: LocalePair;
}

export const CENTERS: MockCenter[] = [
  { id: 'c1', name: 'Clinique Atlas', location: ['Cocody, Abidjan · Côte d’Ivoire', 'Cocody, Abidjan · Côte d’Ivoire'], sites: ['2 sites', '2 sites'], visible: true, status: 'active', since: ['Janv. 2025', 'Jan 2025'] },
  { id: 'c2', name: 'Centre Lumière', location: ['Yopougon, Abidjan', 'Yopougon, Abidjan'], sites: ['1 site', '1 site'], visible: true, status: 'active', since: ['Mars 2025', 'Mar 2025'] },
  { id: 'c3', name: 'Cabinet Soleil', location: ['Plateau, Abidjan', 'Plateau, Abidjan'], sites: ['1 site', '1 site'], visible: false, status: 'pending', since: ['Juin 2026', 'Jun 2026'] },
];

// INVITATIONS

export type InviteState = 'incoming' | 'accepted' | 'declined';

export interface MockInvite {
  id: string;
  center: string;
  ini: string;
  role: LocalePair;
  site: LocalePair;
  meta: LocalePair;
  state: InviteState;
}

export interface InviteBuckets {
  incoming: MockInvite[];
  accepted: MockInvite[];
  declined: MockInvite[];
}

export const INVITATIONS: InviteBuckets = {
  incoming: [
    { id: 'i1', center: 'Polyclinique du Parc', ini: 'PP', role: ['Cardiologue', 'Cardiologist'], site: ['Parc — Site principal', 'Parc — Main site'], meta: ['Envoyée il y a 2 jours · expire dans 5 jours', 'Sent 2 days ago · expires in 5 days'], state: 'incoming' },
    { id: 'i2', center: 'Centre Médical Akwaba', ini: 'CA', role: ['Consultant', 'Consultant'], site: ['Akwaba — Treichville', 'Akwaba — Treichville'], meta: ['Envoyée il y a 4 jours · expire dans 3 jours', 'Sent 4 days ago · expires in 3 days'], state: 'incoming' },
  ],
  accepted: [
    { id: 'i3', center: 'Clinique Atlas', ini: 'CA', role: ['Cardiologue', 'Cardiologist'], site: ['Atlas — Cocody', 'Atlas — Cocody'], meta: ['Acceptée janv. 2025', 'Accepted Jan 2025'], state: 'accepted' },
  ],
  declined: [],
};

// EARNINGS

export const EARN_KPIS: { label: LocalePair; value: string }[] = [
  { label: ['Ce mois-ci', 'This month'], value: '1,24 M F' },
  { label: ['Consultations', 'Consultations'], value: '48' },
  { label: ['Moyenne par visite', 'Avg. per visit'], value: '25 800 F' },
];

export interface MockEarnRow {
  id: string;
  patient: string;
  act: LocalePair;
  date: LocalePair;
  amount: string;
}

export const EARN_ROWS: MockEarnRow[] = [
  { id: 'e1', patient: 'Yasmine Alami', act: ['Consultation', 'Consultation'], date: ['27 juin', '27 Jun'], amount: '25 000 F' },
  { id: 'e2', patient: 'Marc Dubois', act: ['ECG', 'ECG'], date: ['27 juin', '27 Jun'], amount: '40 000 F' },
  { id: 'e3', patient: 'Karim Sefiani', act: ['Consultation', 'Consultation'], date: ['26 juin', '26 Jun'], amount: '25 000 F' },
  { id: 'e4', patient: 'Nadia Cherif', act: ['Échocardiographie', 'Echocardiogram'], date: ['25 juin', '25 Jun'], amount: '60 000 F' },
  { id: 'e5', patient: 'Hugo Martin', act: ['Téléconsultation', 'Teleconsultation'], date: ['24 juin', '24 Jun'], amount: '20 000 F' },
  { id: 'e6', patient: 'Fatou Diallo', act: ['Consultation', 'Consultation'], date: ['24 juin', '24 Jun'], amount: '25 000 F' },
];

// PROFILE

export interface MockProfileField {
  key: string;
  label: LocalePair;
  value: string;
  multiline?: boolean;
}

export const PROFILE_DETAILS: MockProfileField[] = [
  { key: 'name', label: ['Nom complet', 'Full name'], value: 'Dr. Amina Khalil' },
  { key: 'specialty', label: ['Spécialité', 'Specialty'], value: 'Cardiologie' },
  { key: 'councilId', label: ["N° à l'Ordre", 'Professional ID'], value: 'ORD-CI-44120' },
  { key: 'experience', label: ["Années d'expérience", 'Years of experience'], value: '12' },
  { key: 'about', label: ['À propos (visible par les patients)', 'About (shown to patients)'], value: 'Cardiologue consultant, axée sur la prévention, l’hypertension et l’insuffisance cardiaque.', multiline: true },
];

export const PROFILE_CONTACT: MockProfileField[] = [
  { key: 'email', label: ['Email', 'Email'], value: 'a.khalil@loktore.pro' },
  { key: 'phone', label: ['Téléphone', 'Phone'], value: '+225 07 11 22 33' },
];

export const PROFILE_CHECKLIST: { label: LocalePair; done: boolean }[] = [
  { label: ['Nom et spécialité', 'Name & specialty'], done: true },
  { label: ["Numéro à l'Ordre", 'Professional ID'], done: true },
  { label: ['Coordonnées', 'Contact details'], done: true },
  { label: ['Photo de profil', 'Profile photo'], done: false },
  { label: ['Bio et langues', 'Bio & languages'], done: false },
];

// SETTINGS

export const PREF_TOGGLES: {
  key: string;
  label: LocalePair;
  desc: LocalePair;
  on: boolean;
}[] = [
  { key: 'apptAlerts', label: ['Alertes de rendez-vous', 'New appointment alerts'], desc: ['Quand un patient réserve ou annule', 'When a patient books or cancels'], on: true },
  { key: 'reminders', label: ['Rappels de visite', 'Visit reminders'], desc: ['Avant chaque rendez-vous', 'Before each appointment'], on: true },
  { key: 'weekly', label: ['Résumé hebdomadaire', 'Weekly summary'], desc: ['Un récap chaque lundi', 'A digest every Monday'], on: false },
  { key: 'marketing', label: ['Actualités produit', 'Product updates'], desc: ['Nouveautés Loktoré', 'News about Loktore features'], on: false },
];

export const DELEGATION_ROWS: {
  key: string;
  center: string;
  scope: LocalePair;
  on: boolean;
}[] = [
  { key: 'atlas', center: 'Clinique Atlas', scope: ['Le secrétariat gère Cocody et Marcory', 'Front desk may manage Cocody & Marcory'], on: true },
  { key: 'lumiere', center: 'Centre Lumière', scope: ['Le personnel gère Yopougon', 'Staff may manage Yopougon'], on: false },
];

// NOTIFICATIONS

export interface MockNotif {
  id: string;
  icon: 'calendar' | 'shield' | 'wallet' | 'activity' | 'check';
  title: LocalePair;
  desc: LocalePair;
  at: string;
  target: string;
}

export const NOTIFS: MockNotif[] = [
  { id: 'n1', icon: 'calendar', title: ['Nouveau rendez-vous en ligne', 'New online appointment'], desc: ['Fatou Diallo · 10:30 · Cocody', 'Fatou Diallo · 10:30 · Cocody'], at: 'il y a 4 min', target: 'AppointmentDetail:a3' },
  { id: 'n2', icon: 'activity', title: ['Invitation — Polyclinique du Parc', 'Invitation — Polyclinique du Parc'], desc: ['Vous êtes invité comme cardiologue', 'You are invited as a cardiologist'], at: 'il y a 22 min', target: 'Invitations' },
  { id: 'n3', icon: 'wallet', title: ['Relevé de juin disponible', 'June statement available'], desc: ['Revenus 1 240 000 F', 'Income 1,240,000 F'], at: '08:15', target: 'Earnings' },
  { id: 'n4', icon: 'shield', title: ['Profil à compléter', 'Profile to complete'], desc: ['Ajoutez une photo pour mieux ressortir', 'Add a photo to rank higher'], at: 'Hier', target: 'Profile' },
  { id: 'n5', icon: 'check', title: ['MFA activée sur ce téléphone', 'MFA enabled on this phone'], desc: ['iPhone · Abidjan', 'iPhone · Abidjan'], at: 'Lun', target: 'Settings' },
];

// DRAWER / MORE MENU

export interface MockMenuGroup {
  group: LocalePair;
  items: {
    icon:
      | 'home'
      | 'calendar'
      | 'clock'
      | 'users'
      | 'building'
      | 'list'
      | 'wallet'
      | 'activity'
      | 'shield'
      | 'bell'
      | 'gear'
      | 'check'
      | 'clipboard'
      | 'sun';
    label: LocalePair;
    target: string;
    badge?: string;
  }[];
}

export const DRAWER_MENU: MockMenuGroup[] = [
  {
    group: ['Tableau de bord', 'Dashboard'],
    items: [
      { icon: 'sun', label: ["Aujourd'hui", 'Today'], target: 'Dashboard' },
    ],
  },
  {
    group: ['Cabinet', 'Practice'],
    items: [
      { icon: 'sun', label: ["Aujourd'hui", 'Today'], target: 'Dashboard' },
      { icon: 'calendar', label: ['Rendez-vous', 'Appointments'], target: 'Appointments', badge: '3' },
      { icon: 'clock', label: ['Mon agenda', 'My Schedule'], target: 'Schedule' },
      { icon: 'users', label: ['Mes patients', 'My Patients'], target: 'Patients' },
      { icon: 'clipboard', label: ['Ordonnances', 'Prescriptions'], target: 'Prescriptions' },
    ],
  },
  {
    group: ['Réseau', 'Network'],
    items: [
      { icon: 'building', label: ['Mes centres', 'My Centers'], target: 'Centers' },
      { icon: 'activity', label: ['Invitations', 'Invitations'], target: 'Invitations', badge: '2' },
    ],
  },
  {
    group: ['Compte', 'Account'],
    items: [
      { icon: 'list', label: ['Mon profil', 'My Profile'], target: 'Profile' },
      { icon: 'wallet', label: ['Revenus', 'Earnings'], target: 'Earnings' },
      { icon: 'bell', label: ['Notifications', 'Notifications'], target: 'Notifications' },
      { icon: 'gear', label: ['Paramètres', 'Settings'], target: 'Settings' },
    ],
  },
];

export interface MockMoreRow {
  icon: 'bell' | 'wallet' | 'list' | 'calendar' | 'users' | 'building' | 'gear' | 'clipboard';
  label: LocalePair;
  sub: LocalePair;
  badge?: string;
  target: string;
}

export const MORE_ROWS: MockMoreRow[] = [
  { icon: 'clipboard', label: ['Ordonnances', 'Prescriptions'], sub: ['Rédiger, signer, publier', 'Write, sign, publish'], target: 'Prescriptions' },
  { icon: 'building', label: ['Mes centres', 'My centers'], sub: ['Centres et sites associés', 'Associated centers & sites'], target: 'Centers' },
  { icon: 'users', label: ['Invitations', 'Invitations'], sub: ['Demandes des centres', 'Center requests'], badge: '2', target: 'Invitations' },
  { icon: 'list', label: ['Mon profil professionnel', 'My professional profile'], sub: ['Diplômes, bio, visibilité', 'Degrees, bio, visibility'], target: 'Profile' },
  { icon: 'wallet', label: ['Revenus', 'Earnings'], sub: ['Virements et actes', 'Payouts and acts'], target: 'Earnings' },
  { icon: 'bell', label: ['Notifications', 'Notifications'], sub: ['Alertes et rappels', 'Alerts and reminders'], target: 'Notifications' },
  { icon: 'gear', label: ['Paramètres', 'Settings'], sub: ['Préférences et délégation', 'Preferences and delegation'], target: 'Settings' },
];

export const DAY_DATE: LocalePair = ['Lundi 3 août 2026', 'Monday, 3 August 2026'];
