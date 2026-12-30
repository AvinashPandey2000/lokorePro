import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Edge } from 'react-native-safe-area-context';

import { AUTH_CONTENT_MAX, TABLET_CONTENT_MAX } from '@/constants/layout';
import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles } from '@/theme';

// The one screen container (DESIGN_RULES §3): safe areas, background, keyboard
// avoidance and a centred max-width column on tablets. One keyboard strategy
// (react-native-keyboard-controller) for the whole app.
//
// Screens whose main content is a FlatList pass `scrollable={false}` and let the
// list scroll: a FlatList nested in a ScrollView loses virtualization.

export interface ScreenContainerProps {
  children: ReactNode;
  scrollable?: boolean;
  edges?: readonly Edge[];
  /** Tablet column width: `app` (720) for app screens, `form` (468) for auth forms. */
  maxWidth?: 'app' | 'form' | 'none';
  /** Apply the standard screen padding (20). */
  padded?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Root (safe-area) style, e.g. a background matching full-bleed content. */
  style?: StyleProp<ViewStyle>;
  /** Pinned below the scroll body (e.g. a submit bar). */
  footer?: ReactNode;
  testID?: string;
}

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  padded: { padding: theme.spacing.xl },
  column: { width: '100%', alignSelf: 'center', flexGrow: 1 },
  appColumn: { maxWidth: TABLET_CONTENT_MAX },
  formColumn: { maxWidth: AUTH_CONTENT_MAX },
}));

/** Extra room so a focused field is not flush against the keyboard. */
const KEYBOARD_BOTTOM_OFFSET = 24;

export function ScreenContainer({
  children,
  scrollable = true,
  edges = ['top', 'bottom', 'left', 'right'],
  maxWidth = 'app',
  padded = false,
  contentContainerStyle,
  style,
  footer,
  testID,
}: ScreenContainerProps) {
  const styles = useStyles();
  const isTablet = useIsTablet();
  const columnStyle = [
    styles.column,
    isTablet && maxWidth === 'app' && styles.appColumn,
    isTablet && maxWidth === 'form' && styles.formColumn,
    padded && styles.padded,
    contentContainerStyle,
  ];

  return (
    <SafeAreaView style={[styles.root, style]} edges={edges} testID={testID}>
      {scrollable ? (
        <KeyboardAwareScrollView
          style={styles.fill}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
          showsVerticalScrollIndicator={false}
        >
          <View style={columnStyle}>{children}</View>
        </KeyboardAwareScrollView>
      ) : (
        <View style={[styles.fill, columnStyle]}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}
