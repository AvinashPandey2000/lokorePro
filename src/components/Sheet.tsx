import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TABLET_SHEET_MAX } from '@/constants/layout';
import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles } from '@/theme';

import { IconButton } from './IconButton';
import { ThemedText } from './ThemedText';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  /** Virtualized option lists own their scrolling. */
  listBody?: boolean;
}

const useStyles = makeStyles((theme) => ({
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.overlay },
  fill: { flex: 1 },
  dock: { flex: 1, justifyContent: 'flex-end' },
  dockTablet: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: theme.spacing.xl },
  card: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    paddingBottom: theme.spacing.lg,
    maxHeight: '90%',
    width: '100%',
    ...theme.shadow.floating,
  },
  cardTablet: { maxWidth: TABLET_SHEET_MAX, maxHeight: '80%', borderRadius: theme.radius.xl },
  // Same grabber as the dial picker: signals a dismissible bottom sheet on phones.
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: theme.radius.full,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  title: { flex: 1, minWidth: 0 },
  list: { flexShrink: 1 },
  scroll: { flexGrow: 0 },
  body: { paddingHorizontal: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: theme.spacing.sm },
}));

/**
 * Bottom sheet on phones, centred dialog card on tablets. A plain `Modal`
 * keeps it predictable across nested navigators.
 */
export function Sheet({ visible, onClose, title, closeLabel, children, contentStyle, listBody = false }: SheetProps) {
  const styles = useStyles();
  const isTablet = useIsTablet();
  const avoidKeyboard = listBody && Platform.OS === 'ios';
  const content = (
    <SafeAreaView
      pointerEvents="box-none"
      edges={isTablet ? ['top', 'bottom'] : ['left', 'right']}
      style={[styles.dock, isTablet && styles.dockTablet]}
    >
      <SafeAreaView
        edges={isTablet ? [] : ['bottom']}
        style={[styles.card, isTablet && styles.cardTablet]}
        accessibilityViewIsModal
      >
        {isTablet ? null : <View style={styles.grabber} />}
        <View style={styles.header}>
          <ThemedText variant="h2" accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          <IconButton icon="close" color="textMuted" accessibilityLabel={closeLabel} onPress={onClose} />
        </View>
        {listBody ? (
          <View style={[styles.body, styles.list, contentStyle]}>{children}</View>
        ) : (
          <KeyboardAwareScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={[styles.body, contentStyle]}
          >
            {children}
          </KeyboardAwareScrollView>
        )}
      </SafeAreaView>
    </SafeAreaView>
  );
  return (
    <Modal
      visible={visible}
      transparent
      animationType={isTablet ? 'fade' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
      {avoidKeyboard ? (
        <KeyboardAvoidingView style={styles.fill} pointerEvents="box-none" behavior="padding">
          {content}
        </KeyboardAvoidingView>
      ) : content}
    </Modal>
  );
}
