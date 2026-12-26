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
    group: ['Cabinet', 'Practice'],
    items: [
      { icon: 'sun', label: ["Aujourd'hui", 'Today'], target: 'Dashboard' },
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

export const MORE_GROUPS: MenuItem[][] = [
  [
    { icon: 'clipboard', label: ['Ordonnances', 'Prescriptions'], target: 'Prescriptions' },
    { icon: 'medicalHome', label: ['Mes centres', 'My Centers'], target: 'Centers' },
    { icon: 'mail', label: ['Invitations', 'Invitations'], target: 'Invitations' },
  ],
  [
    { icon: 'wallet', label: ['Revenus', 'Earnings'], target: 'Earnings' },
    { icon: 'bell', label: ['Notifications', 'Notifications'], target: 'Notifications' },
    { icon: 'gear', label: ['Paramètres', 'Settings'], target: 'Settings' },
  ],
];

/** Legacy provider screens carried over from the first app shell. */
export const LEGACY_ROWS: MenuItem[] = [
  { icon: 'home', label: ['Accueil (ancien)', 'Home (legacy)'], target: 'LegacyHome' },
  { icon: 'list', label: ['Fil (ancien)', 'Feed (legacy)'], target: 'LegacyFeed' },
  { icon: 'play', label: ['Réels (ancien)', 'Reels (legacy)'], target: 'LegacyReels' },
  { icon: 'chat', label: ['Messages (ancien)', 'Chat (legacy)'], target: 'LegacyChat' },
  { icon: 'bell', label: ['Notifications (ancien)', 'Notifications (legacy)'], target: 'LegacyNotifications' },
];
