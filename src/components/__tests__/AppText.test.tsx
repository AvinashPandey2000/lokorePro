import { render, screen } from '@testing-library/react-native';
import * as RN from 'react-native';

import { ThemeProvider, control, createTypography, fontFamily, radius, spacing } from '@/theme';
import { AppText } from '../AppText';
import { ThemedText } from '../ThemedText';
import { Button } from '../Button';

afterEach(() => jest.restoreAllMocks());

it('uses the compact reference scale and the embedded Commissioner faces', () => {
  const roles = createTypography(350);
  for (const [role, fontSize, lineHeight, weight, letterSpacing] of [
    ['display', 24, 30, 'bold', -0.4],
    ['h1', 20, 26, 'bold', -0.3],
    ['h2', 17, 22, 'semibold', -0.2],
    ['h3', 15, 20, 'semibold', 0],
    ['body', 14, 20, 'regular', 0],
    ['bodyMedium', 14, 20, 'medium', 0],
    ['subtext', 12, 16, 'medium', 0],
    ['caption', 12, 16, 'regular', 0],
    ['micro', 11, 14, 'medium', 0],
  ] as const) {
    expect(roles[role]).toMatchObject({ fontSize, lineHeight, fontFamily: fontFamily[weight], letterSpacing });
  }
  expect(roles.title).toBe(roles.h3);
  expect(roles.label).toBe(roles.bodyMedium);
  expect(roles.bodyLg).toBe(roles.bodyMedium);
  expect(roles.tab).toBe(roles.micro);
  expect(ThemedText).toBe(AppText);
});

it('bounds scaling on narrow windows and tablets without multiplying the system font scale twice', () => {
  expect(createTypography(240)).toEqual(createTypography(320));
  expect(createTypography(320).micro.fontSize).toBe(11);
  expect(createTypography(320).caption.fontSize).toBe(12);
  expect(createTypography(390).body.fontSize).toBeCloseTo(14 * (1 + 0.3 * (390 / 350 - 1)), 2);
  expect(createTypography(1024)).toEqual(createTypography(440));
  for (const width of [320, 350, 375, 390, 430, 768, 1024]) {
    for (const role of Object.values(createTypography(width))) {
      expect(role.lineHeight).toBeGreaterThan(role.fontSize);
    }
  }
});

it('updates after a window resize and forwards text props, overrides and accessibility roles', async () => {
  const dimensions = jest.spyOn(jest.requireActual<typeof RN>('react-native'), 'useWindowDimensions');
  const content = () => (
    <ThemeProvider scheme="dark">
      <AppText variant="h1" testID="heading">Rendez-vous à confirmer</AppText>
      <ThemedText variant="caption" weight="medium" numberOfLines={2} align="center" style={{ letterSpacing: 0.1 }}>
        Équipe de soins
      </ThemedText>
    </ThemeProvider>
  );
  dimensions.mockReturnValue({ width: 320, height: 568, scale: 2, fontScale: 1.8 });
  const view = await render(content());
  const heading = screen.getByRole('header');
  expect(heading.props.allowFontScaling).toBe(true);
  expect(heading.props.maxFontSizeMultiplier).toBe(1.2);
  expect(heading).toHaveStyle(createTypography(320).h1);
  const caption = screen.getByText('Équipe de soins');
  expect(caption.props.numberOfLines).toBe(2);
  expect(caption).toHaveStyle({ fontFamily: fontFamily.medium, textAlign: 'center', letterSpacing: 0.1 });
  dimensions.mockReturnValue({ width: 844, height: 390, scale: 3, fontScale: 1 });
  await view.rerender(content());
  expect(screen.getByTestId('heading')).toHaveStyle(createTypography(390).h1);
});

it('uses the named Android face without requesting a synthetic bold asset', () => {
  jest.replaceProperty(RN.Platform, 'OS', 'android');
  expect(createTypography(350).h1).toMatchObject({ fontFamily: fontFamily.bold, fontWeight: 'normal' });
});

it('uses the grid and preserves 44-point targets for compact controls', async () => {
  expect([spacing.xs, spacing.sm, spacing.md, spacing.lg, spacing.xl, spacing['2xl'], spacing['3xl']])
    .toEqual([4, 8, 12, 16, 20, 24, 32]);
  expect([radius.sm, radius.md, radius.lg, radius.xl, radius.full]).toEqual([8, 12, 16, 24, 9999]);
  expect(control.iconButton).toBe(44);
  await render(
    <ThemeProvider>
      <Button title="Confirmer le rendez-vous" />
      <Button title="Fermer" size="compact" />
    </ThemeProvider>,
  );
  expect(screen.getByRole('button', { name: 'Confirmer le rendez-vous' })).toHaveStyle({ minHeight: 48, borderRadius: 12 });
  expect(screen.getByRole('button', { name: 'Fermer' })).toHaveStyle({ minHeight: 44 });
  expect(screen.getByText('Fermer')).toHaveStyle({ fontFamily: fontFamily.medium, lineHeight: 20 });
});
