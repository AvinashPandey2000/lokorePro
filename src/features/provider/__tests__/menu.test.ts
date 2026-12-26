import { DRAWER_MENU, menuBadge } from '../menu';
import type { MenuItem } from '../menu';

const invitations: MenuItem = { icon: 'mail', label: ['Invitations', 'Invitations'], target: 'Invitations', badge: '2' };
const profile: MenuItem = { icon: 'user', label: ['Mon profil', 'My Profile'], target: 'Profile' };

describe('menuBadge', () => {
  it('falls back to the static badge when no live count is known', () => {
    expect(menuBadge(invitations, {})).toBe('2');
    expect(menuBadge(profile, {})).toBeUndefined();
  });

  it('prefers the live count for the item target', () => {
    expect(menuBadge(invitations, { Invitations: 5 })).toBe('5');
  });

  it('hides the bubble when the live count is zero', () => {
    expect(menuBadge(invitations, { Invitations: 0 })).toBeUndefined();
  });
});

describe('DRAWER_MENU', () => {
  it('places Today first under Practice', () => {
    expect(DRAWER_MENU.map((group) => group.group[1])).toEqual(['Practice', 'Network', 'Account']);
    expect(DRAWER_MENU[0]?.items[0]?.target).toBe('Dashboard');
  });
});
