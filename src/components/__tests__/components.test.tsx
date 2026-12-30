import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { AppError } from '@/core/api/appError';
import { changeLanguage } from '@/core/i18n';
import { createTestContext, makeWrapper } from '@/test-utils/providers';
import { darkTheme, lightTheme } from '@/theme';

import { AvailabilitySheet } from '@/features/schedule/components/AvailabilitySheet';
import { MultiSelect } from '../Select';
import { AppHeader } from '../AppHeader';
import { Badge } from '../Badge';
import { Banner } from '../Banner';
import { Button } from '../Button';
import { Checkbox } from '../Checkbox';
import { ErrorState } from '../ErrorState';
import { OtpInput, sanitizeOtp } from '../OtpInput';
import { QueryState } from '../QueryState';
import { TextField } from '../TextField';
import { ThemedText } from '../ThemedText';

const renderWith = async (ui: ReactElement, scheme: 'light' | 'dark' = 'light') =>
  render(ui, { wrapper: makeWrapper(createTestContext(), scheme) });

beforeAll(async () => {
  await changeLanguage('en');
});

describe('Button', () => {
  it('calls onPress and exposes its role and label', async () => {
    const onPress = jest.fn();
    await renderWith(<Button title="Sign in" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('blocks repeated presses while loading and announces busy', async () => {
    const onPress = jest.fn();
    await renderWith(<Button title="Save" onPress={onPress} loading />);
    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
  });
});

describe('TextField', () => {
  it.each([false, true])('uses native iOS line metrics only for single-line fields (multiline=%s)', async multiline => {
    await renderWith(<TextField label="Name" value="Example" leftIcon="user" variant="prominent" multiline={multiline} />);
    const input = screen.getByLabelText('Name');
    const style = StyleSheet.flatten(input.props.style);
    expect(style.lineHeight).toBe(multiline || Platform.OS !== 'ios' ? lightTheme.typography.body.lineHeight : undefined);
    expect(style.fontSize).toBe(lightTheme.typography.body.fontSize);
    expect(input.props.allowFontScaling).toBe(true);
    expect(input.props.maxFontSizeMultiplier).toBe(1.2);
    expect(style.minHeight).toBe(multiline ? 96 : 48);
  });

  it('shows an inline error as an alert', async () => {
    await renderWith(<TextField label="Email" value="" onChangeText={() => {}} error="Enter a valid email address" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
  });

  it('toggles password visibility with an accessible button', async () => {
    await renderWith(<TextField label="Password" value="x" onChangeText={() => {}} secureTextEntry />);
    const toggle = screen.getByRole('button', { name: 'Show password' });
    await fireEvent.press(toggle);
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeOnTheScreen();
  });
});

describe('OtpInput', () => {
  it('keeps only digits up to the code length', () => {
    expect(sanitizeOtp('12a3-45 6789', 6)).toBe('123456');
  });

  it('forwards sanitised input and submits a complete code', async () => {
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    await renderWith(<OtpInput value="123456" onChangeText={onChange} onSubmit={onSubmit} accessibilityLabel="Code" />);
    await fireEvent.changeText(screen.getByTestId('otp-input'), '98x7');
    expect(onChange).toHaveBeenCalledWith('987');
    await fireEvent(screen.getByTestId('otp-input'), 'submitEditing');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('feedback states', () => {
  it('ErrorState explains a failure in plain language and retries', async () => {
    const onRetry = jest.fn();
    await renderWith(<ErrorState error={new AppError({ kind: 'server', message: 'NPE at /v2/x' })} onRetry={onRetry} />);
    expect(screen.queryByText(/NPE/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('ErrorState shows the offline copy for connectivity failures', async () => {
    await renderWith(<ErrorState error={{ code: 'ERR_NETWORK' }} />);
    expect(screen.getByText('Connection problem')).toBeOnTheScreen();
  });

  it('QueryState keeps cached data visible even when a refetch failed', async () => {
    const query = { data: ['x'], error: new Error('x'), isPending: false, isError: true, isFetching: false, refetch: jest.fn() };
    await renderWith(<QueryState query={query}>{(data) => <ThemedText>{`rows ${data.length}`}</ThemedText>}</QueryState>);
    expect(screen.getByText('rows 1')).toBeOnTheScreen();
  });

  it('QueryState shows a skeleton, not an empty state, on first load', async () => {
    const query = { data: undefined, error: null, isPending: true, isError: false, isFetching: true, refetch: jest.fn() };
    await renderWith(<QueryState query={query}>{() => <ThemedText>loaded</ThemedText>}</QueryState>);
    expect(screen.queryByText('loaded')).toBeNull();
    expect(screen.getByRole('progressbar')).toBeOnTheScreen();
  });

  it('Banner renders nothing without a message', async () => {
    await renderWith(<Banner message={null} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Checkbox and Badge', () => {
  it('toggles and reports its checked state', async () => {
    const onChange = jest.fn();
    await renderWith(<Checkbox checked={false} onChange={onChange} label="Keep me signed in" />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Keep me signed in' }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('carries meaning in text, not colour alone', async () => {
    await renderWith(<Badge label="Confirmed" tone="success" />);
    expect(screen.getByText('Confirmed')).toBeOnTheScreen();
  });
});

describe('theme', () => {
  it('renders text with the scheme-specific colour', async () => {
    await renderWith(<ThemedText>light</ThemedText>, 'light');
    expect(screen.getByText('light')).toHaveStyle({ color: lightTheme.colors.text });
    await renderWith(<ThemedText>dark</ThemedText>, 'dark');
    expect(screen.getByText('dark')).toHaveStyle({ color: darkTheme.colors.text });
  });

  it('defines every colour role for both schemes', () => {
    expect(Object.keys(darkTheme.colors).sort()).toEqual(Object.keys(lightTheme.colors).sort());
  });
});

it('keeps multi-selection while filtering and clearing the search sheet', async () => {
  const save = jest.fn();
  await renderWith(
    <MultiSelect
      label="Sites"
      placeholder="Select"
      value={['north']}
      options={[{ value: 'north', label: 'North' }, { value: 'south', label: 'South' }]}
      onChange={save}
    />,
    'dark',
  );
  await fireEvent.press(screen.getByLabelText('Sites, North'));
  const search = await screen.findByLabelText('Search');
  await fireEvent.changeText(search, 'west');
  expect(screen.getByText('No results for this search.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Clear search'));
  await fireEvent.press(screen.getByText('South'));
  await fireEvent.press(screen.getByText('Done'));
  expect(save).toHaveBeenCalledWith(['north', 'south']);
});

it('selects a day from the seven accessible availability controls', async () => {
  await renderWith(<AvailabilitySheet visible onClose={jest.fn()} />);
  expect(screen.getAllByRole('radio')).toHaveLength(7);
  await fireEvent.press(screen.getByRole('radio', { name: 'Friday' }));
  expect(screen.getByRole('radio', { name: 'Friday' })).toBeSelected();
  expect(screen.getByRole('radio', { name: 'Monday' })).not.toBeSelected();
});

describe('AppHeader', () => {
  const labels = { menuLabel: 'Menu', backLabel: 'Back', bellLabel: 'Notifications' };
  it.each(['light', 'dark'] as const)('keeps the date and full accessible unread count in %s mode', async scheme => {
    const onMenu = jest.fn();
    const onBell = jest.fn();
    const theme = scheme === 'dark' ? darkTheme : lightTheme;
    await renderWith(
      <AppHeader {...labels} title="Programme du jour" subtitle="vendredi 25 décembre"
        onMenu={onMenu} onBell={onBell} unread={124} />, scheme,
    );
    expect(screen.getByTestId('shell-header')).toHaveStyle({
      backgroundColor: scheme === 'dark' ? theme.colors.brandDeep : theme.colors.primary,
      borderBottomLeftRadius: theme.radius.lg,
      borderBottomRightRadius: theme.radius.lg,
    });
    expect(screen.getByText('Programme du jour')).toHaveStyle({ textAlign: 'center', color: theme.colors.onBrand });
    expect(screen.getByRole('header', { name: 'Programme du jour' }).props.numberOfLines).toBeUndefined();
    expect(screen.getByText('vendredi 25 décembre').props.numberOfLines).toBeUndefined();
    expect(screen.getByText('99+', { includeHiddenElements: true })).toHaveStyle({ color: theme.colors.primaryText });
    await fireEvent.press(screen.getByRole('button', { name: 'Menu' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Notifications (124)' }));
    expect(onMenu).toHaveBeenCalledTimes(1);
    expect(onBell).toHaveBeenCalledTimes(1);
  });

  it('prefers back on detail screens and hides a zero count', async () => {
    const onBack = jest.fn();
    await renderWith(<AppHeader {...labels} title="Profile" onMenu={jest.fn()} onBack={onBack} onBell={jest.fn()} />);
    expect(screen.queryByLabelText('Menu')).toBeNull();
    expect(screen.getByLabelText('Notifications')).toBeOnTheScreen();
    expect(screen.queryByText('0', { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByLabelText('Back'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
