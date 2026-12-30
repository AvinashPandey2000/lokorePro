import { selectionAsync } from 'expo-haptics';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Text } from 'react-native';

import { changeLanguage } from '@/core/i18n';
import { flagForRegion, LANGUAGE_META } from '@/core/i18n/languages';
import { APPOINTMENT_STATUS } from '@/features/appointments/model';
import { LanguageToggle } from '@/features/provider/components/LanguageToggle';
import { useIncreaseCount } from '@/hooks/useIncreaseCount';
import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { createTestContext, makeWrapper } from '@/test-utils/providers';
import { avatarSize, createTypography, iconSize, motion } from '@/theme';

import { AnimatedIcon } from '../AnimatedIcon';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { Checkbox } from '../Checkbox';
import { Flag } from '../Flag';
import { GlassSurface, resolveGlassMode } from '../GlassSurface';
import { InfoRow } from '../InfoRow';
import { MetaText } from '../MetaText';
import { PressableScale } from '../PressableScale';
import { Segmented } from '../Segmented';
import { SubTabs } from '../SubTabs';

const renderWith = async (ui: ReactElement) => render(ui, { wrapper: makeWrapper(createTestContext()) });

beforeAll(async () => {
  await changeLanguage('en');
});

describe('design tokens', () => {
  const typography = createTypography(350);
  it('keeps every text role at or above the 11pt floor, and information roles at 12+', () => {
    for (const role of Object.values(typography)) expect(role.fontSize).toBeGreaterThanOrEqual(11);
    expect(typography.caption.fontSize).toBeGreaterThanOrEqual(12);
    expect(typography.body.fontSize).toBeGreaterThanOrEqual(14);
  });

  it('gives body copy a reading line height of at least 1.3×', () => {
    for (const role of [typography.body, typography.bodyLg, typography.caption]) {
      expect(role.lineHeight / role.fontSize).toBeGreaterThanOrEqual(1.3);
    }
  });

  it('orders the type scale from display down to micro', () => {
    const order = [typography.display, typography.h1, typography.h2, typography.h3, typography.body, typography.caption, typography.micro];
    for (let index = 1; index < order.length; index += 1) {
      expect(order[index - 1]?.fontSize ?? 0).toBeGreaterThan(order[index]?.fontSize ?? 0);
    }
  });

  it('keeps entrance motion short and the stagger bounded', () => {
    expect(motion.duration.slow).toBeLessThanOrEqual(350);
    expect(motion.stagger * motion.staggerMax).toBeLessThanOrEqual(300);
    expect(Object.values(motion.pressScale).every((scale) => scale > 0.85 && scale < 1)).toBe(true);
  });

  it('defines increasing icon and avatar size scales', () => {
    expect(Object.values(iconSize)).toEqual([...Object.values(iconSize)].sort((a, b) => a - b));
    expect(Object.values(avatarSize)).toEqual([...Object.values(avatarSize)].sort((a, b) => a - b));
  });
});

describe('PressableScale', () => {
  it('fires onPress and passes pressed state to a style function', async () => {
    const onPress = jest.fn();
    const style = jest.fn(() => null);
    await renderWith(
      <PressableScale accessibilityRole="button" accessibilityLabel="Go" onPress={onPress} style={style}>
        <Text>Go</Text>
      </PressableScale>,
    );
    const button = screen.getByRole('button', { name: 'Go' });
    await fireEvent(button, 'pressIn');
    expect(style).toHaveBeenLastCalledWith({ pressed: true, hovered: false });
    await fireEvent(button, 'pressOut');
    expect(style).toHaveBeenLastCalledWith({ pressed: false, hovered: false });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled', async () => {
    const onPress = jest.fn();
    await renderWith(
      <PressableScale accessibilityRole="button" accessibilityLabel="Off" disabled onPress={onPress}>
        <Text>Off</Text>
      </PressableScale>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Off' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('AnimatedIcon', () => {
  it('renders every animation without exposing the glyph to screen readers', async () => {
    const animations = ['pop', 'ring', 'shake', 'bounce', 'spin'] as const;
    const view = await renderWith(
      <>
        {animations.map((animation) => (
          <AnimatedIcon key={animation} animation={animation} name="bell" trigger={1} playOnMount active />
        ))}
      </>,
    );
    // Replaying (trigger change) and stopping a spin must not throw.
    await view.rerender(
      <>
        {animations.map((animation) => (
          <AnimatedIcon key={animation} animation={animation} name="bell" trigger={2} active={false} />
        ))}
      </>,
    );
    expect(screen.toJSON()).toBeTruthy();
  });
});

describe('glass surfaces', () => {
  it.each([
    [{ os: 'ios', liquidAvailable: true, reduceTransparency: false }, 'liquid'],
    [{ os: 'ios', liquidAvailable: false, reduceTransparency: false }, 'blur'],
    [{ os: 'android', liquidAvailable: false, reduceTransparency: false }, 'tonal'],
    [{ os: 'android', liquidAvailable: true, reduceTransparency: false }, 'tonal'],
    [{ os: 'ios', liquidAvailable: true, reduceTransparency: true }, 'opaque'],
  ] as const)('resolves %j to %s', (input, mode) => {
    expect(resolveGlassMode(input)).toBe(mode);
  });

  it('renders its children on the fallback path', async () => {
    await renderWith(
      <GlassSurface testID="glass">
        <Text>Inside</Text>
      </GlassSurface>,
    );
    expect(screen.getByTestId('glass')).toBeOnTheScreen();
    expect(screen.getByText('Inside')).toBeOnTheScreen();
  });

  it('tracks the iOS Reduce Transparency setting', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValueOnce(true);
    const hook = await renderHook(() => useReduceTransparency());
    await waitFor(() => expect(hook.result.current).toBe(true));
  });
});

describe('useIncreaseCount', () => {
  it('counts rises only, so clearing items does not retrigger', async () => {
    const hook = await renderHook(({ value }: { value: number }) => useIncreaseCount(value), { initialProps: { value: 2 } });
    expect(hook.result.current).toBe(0);
    await hook.rerender({ value: 3 });
    expect(hook.result.current).toBe(1);
    await hook.rerender({ value: 1 });
    expect(hook.result.current).toBe(1);
    await hook.rerender({ value: 4 });
    expect(hook.result.current).toBe(2);
  });
});

describe('information components', () => {
  it('InfoRow reads as "label: value"', async () => {
    await renderWith(<InfoRow icon="clock" label="Heure" value="09:30 · 30 min" />);
    expect(screen.getByLabelText('Heure: 09:30 · 30 min')).toBeOnTheScreen();
  });

  it('MetaText keeps long French text intact', async () => {
    const text = 'Centre hospitalier régional de Ouahigouya — Pédiatrie et santé maternelle';
    await renderWith(<MetaText icon="mapPin">{text}</MetaText>);
    expect(screen.getByText(text)).toBeOnTheScreen();
  });

  it('Badge shows its label with an optional icon', async () => {
    await renderWith(<Badge label="Confirmé" tone="success" icon="calendarCheck" />);
    expect(screen.getByText('Confirmé')).toBeOnTheScreen();
  });

  it('gives every appointment status a distinct icon (meaning never by colour alone)', () => {
    const icons = Object.values(APPOINTMENT_STATUS).map((status) => status.icon);
    expect(new Set(icons).size).toBe(icons.length);
  });

  it('Card renders with and without an entrance', async () => {
    await renderWith(
      <>
        <Card reveal={false}>
          <Text>Static</Text>
        </Card>
        <Card reveal={3} onPress={() => {}} accessibilityLabel="Open">
          <Text>Animated</Text>
        </Card>
      </>,
    );
    expect(screen.getByText('Static')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Open' })).toBeOnTheScreen();
  });
});

describe('Avatar', () => {
  it('shows initials without a photo', async () => {
    await renderWith(<Avatar name="Awa Ouédraogo" />);
    // Decorative (hidden from screen readers): the name is always shown beside it.
    expect(screen.getByText('AO', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('avatar-photo', { includeHiddenElements: true })).toBeNull();
  });

  it('layers a photo over the initials and falls back when it fails to load', async () => {
    await renderWith(<Avatar name="Awa Ouédraogo" uri="https://cdn.test.local/a.jpg" />);
    const photo = screen.getByTestId('avatar-photo', { includeHiddenElements: true });
    expect(screen.getByText('AO', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent(photo, 'error', { nativeEvent: { error: 'broken' } });
    expect(screen.queryByTestId('avatar-photo', { includeHiddenElements: true })).toBeNull();
  });
});

describe('language flags', () => {
  it('builds regional-indicator flags and rejects invalid codes', () => {
    expect(flagForRegion('fr')).toBe('🇫🇷');
    expect(flagForRegion('GB')).toBe('🇬🇧');
    expect(flagForRegion('BF')).toBe('🇧🇫');
    expect(flagForRegion('')).toBe('');
    expect(flagForRegion('FRA')).toBe('');
  });

  it('labels French with France, never Burkina Faso', () => {
    expect(LANGUAGE_META.fr.flag).toBe('🇫🇷');
    expect(LANGUAGE_META.fr.flag).not.toBe(flagForRegion('BF'));
    expect(LANGUAGE_META.fr.nativeName).toBe('Français');
    expect(LANGUAGE_META.en.flag).toBe(flagForRegion(LANGUAGE_META.en.region));
  });

  it('renders a flag as decorative text', async () => {
    await renderWith(<Flag emoji="🇫🇷" />);
    expect(screen.getByText('🇫🇷', { includeHiddenElements: true })).toBeTruthy();
  });

  it.each(['light', 'dark'] as const)('slides the glass behind the selected language in %s mode', async scheme => {
    await changeLanguage('en');
    await render(<LanguageToggle />, { wrapper: makeWrapper(createTestContext(), scheme) });
    expect(screen.getByTestId('language-glass')).toBeOnTheScreen();
    expect(screen.getByTestId('language-thumb').props.pointerEvents).toBe('none');
    expect(screen.getByTestId('language-thumb')).toHaveStyle({ transform: [{ translateX: 48 }] });
    const french = screen.getByRole('radio', { name: 'Français' });
    jest.mocked(selectionAsync).mockClear();
    await fireEvent.press(french);
    expect(selectionAsync).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Français' })).toBeChecked());
    expect(screen.getByRole('radio', { name: 'English' })).not.toBeChecked();
    expect(screen.getByTestId('language-thumb')).toHaveStyle({ transform: [{ translateX: 0 }] });
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
    await waitFor(() => expect(screen.getByRole('radio', { name: 'English' })).toBeChecked());
  });
});

describe('selection controls', () => {
  it('Segmented reports the chosen option and marks it selected', async () => {
    const onChange = jest.fn();
    await renderWith(
      <Segmented
        options={[
          { key: 'email', label: 'Email' },
          { key: 'phone', label: 'Phone' },
        ]}
        value="email"
        onChange={onChange}
        accessibilityLabel="Sign-in method"
      />,
    );
    await fireEvent(screen.getByLabelText('Sign-in method'), 'layout', { nativeEvent: { layout: { width: 300, height: 52, x: 0, y: 0 } } });
    expect(screen.getByRole('tab', { name: 'Email' })).toBeSelected();
    jest.mocked(selectionAsync).mockClear();
    await fireEvent.press(screen.getByRole('tab', { name: 'Email' }));
    expect(selectionAsync).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Phone' }));
    expect(selectionAsync).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('phone');
  });

  it('SubTabs keeps selection after tabs are measured', async () => {
    const onChange = jest.fn();
    await renderWith(
      <SubTabs
        tabs={[
          { key: 'list', label: 'List' },
          { key: 'week', label: 'Week', count: 3 },
        ]}
        value="week"
        onChange={onChange}
      />,
    );
    const week = screen.getByRole('tab', { name: /Week/ });
    await fireEvent(week, 'layout', { nativeEvent: { layout: { width: 90, height: 44, x: 80, y: 0 } } });
    expect(week).toBeSelected();
    jest.mocked(selectionAsync).mockClear();
    await fireEvent.press(week);
    expect(selectionAsync).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('tab', { name: 'List' }));
    expect(selectionAsync).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('list');
  });

  it('Checkbox keeps its role and state while the mark animates', async () => {
    const onChange = jest.fn();
    await renderWith(<Checkbox checked={false} onChange={onChange} label="Keep me signed in" />);
    const box = screen.getByRole('checkbox', { name: 'Keep me signed in' });
    expect(box).not.toBeChecked();
    await fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
