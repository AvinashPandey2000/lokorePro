import type { IconName } from '@/components/Icon';
import type { LocalePair } from '@/core/i18n';

// Navigation menus for the drawer and the More tab. They are app configuration,
// not server data. `target` strings resolve through `hrefForTarget`.

export interface MenuItem {
  icon: IconName;
  label: LocalePair;
  target: string;
  badge?: string;
  sub?: LocalePair;
}

export interface MenuGroup {
  group: LocalePair;
  items: MenuItem[];
}

export const DRAWER_MENU: MenuGroup[] = [
  {
    group: ['Tableau de bord', 'Dashboard'],
    items: [{ icon: 'sun', label: ["Aujourd'hui", 'Today'], target: 'Dashboard' }],
  },
  {
    group: ['Cabinet', 'Practice'],
    items: [
      { icon: 'calendar', label: ['Rendez-vous', 'Appointments'], target: 'Appointments', badge: '3' },
      { icon: 'clock', label: ['Mon agenda', 'My Schedule'], target: 'Schedule' },
      { icon: 'patientGroup', label: ['Mes patients', 'My Patients'], target: 'Patients' },
      { icon: 'clipboard', label: ['Ordonnances', 'Prescriptions'], target: 'Prescriptions' },
    ],
  },
  {
    group: ['Réseau', 'Network'],
    items: [
      { icon: 'building', label: ['Mes centres', 'My Centers'], target: 'Centers' },
      { icon: 'mail', label: ['Invitations', 'Invitations'], target: 'Invitations', badge: '2' },
    ],
  },
  {
    group: ['Compte', 'Account'],
    items: [
      { icon: 'user', label: ['Mon profil', 'My Profile'], target: 'Profile' },
      { icon: 'wallet', label: ['Revenus', 'Earnings'], target: 'Earnings' },
      { icon: 'bell', label: ['Notifications', 'Notifications'], target: 'Notifications' },
      { icon: 'gear', label: ['Paramètres', 'Settings'], target: 'Settings' },
    ],
  },
];

/**
 * The count bubble shown next to a menu item. A live count for the item's
 * target wins over the static fallback; a live zero hides the bubble.
 */
export const menuBadge = (item: MenuItem, liveCounts: Partial<Record<string, number>>): string | undefined => {
  const live = liveCounts[item.target];
  if (live === undefined) return item.badge;
  return live > 0 ? String(live) : undefined;
};

export const MORE_ROWS: MenuItem[] = [
  { icon: 'clipboard', label: ['Ordonnances', 'Prescriptions'], sub: ['Rédiger, signer, publier', 'Write, sign, publish'], target: 'Prescriptions' },
  { icon: 'building', label: ['Mes centres', 'My centers'], sub: ['Centres et sites associés', 'Associated centers & sites'], target: 'Centers' },
  { icon: 'patientGroup', label: ['Invitations', 'Invitations'], sub: ['Demandes des centres', 'Center requests'], badge: '2', target: 'Invitations' },
  { icon: 'user', label: ['Mon profil professionnel', 'My professional profile'], sub: ['Diplômes, bio, visibilité', 'Degrees, bio, visibility'], target: 'Profile' },
  { icon: 'wallet', label: ['Revenus', 'Earnings'], sub: ['Virements et actes', 'Payouts and acts'], target: 'Earnings' },
  { icon: 'bell', label: ['Notifications', 'Notifications'], sub: ['Alertes et rappels', 'Alerts and reminders'], target: 'Notifications' },
  { icon: 'gear', label: ['Paramètres', 'Settings'], sub: ['Préférences et délégation', 'Preferences and delegation'], target: 'Settings' },
];

/** Legacy provider screens carried over from the first app shell. */
export const LEGACY_ROWS: MenuItem[] = [
  { icon: 'home', label: ['Accueil (ancien)', 'Home (legacy)'], target: 'LegacyHome' },
  { icon: 'list', label: ['Fil (ancien)', 'Feed (legacy)'], target: 'LegacyFeed' },
  { icon: 'play', label: ['Réels (ancien)', 'Reels (legacy)'], target: 'LegacyReels' },
  { icon: 'chat', label: ['Messages (ancien)', 'Chat (legacy)'], target: 'LegacyChat' },
  { icon: 'bell', label: ['Notifications (ancien)', 'Notifications (legacy)'], target: 'LegacyNotifications' },
];
