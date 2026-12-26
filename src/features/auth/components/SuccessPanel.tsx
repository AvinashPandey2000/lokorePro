import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { useAuthStyles } from '../useAuthStyles';

import { Button } from '@/components/Button';
import { IconTile } from '@/components/IconTile';
import { ThemedText } from '@/components/ThemedText';
import { makeStyles } from '@/theme';

const TILE = 96;

const useStyles = makeStyles((theme) => ({
  // Fills the full-height phone card: message centred, action in the thumb zone.
  root: { flexGrow: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xl },
  tile: { borderRadius: theme.radius.xl },
  title: { marginTop: theme.spacing.md },
  body: { maxWidth: 290 },
}));

export interface SuccessPanelProps {
  title: string;
  body: string;
  action: string;
  onAction: () => void;
  loading?: boolean;
  registration?: boolean;
}

/** Centred success confirmation with one action. */
export function SuccessPanel({ title, body, action, onAction, registration = false, loading = false }: SuccessPanelProps) {
  const styles = useStyles();
  const auth = useAuthStyles();
  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {/* The confirmation lands with a spring: the moment of success, not decoration. */}
        <Animated.View entering={ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System)}>
          <IconTile icon="checkDecagram" size={TILE} style={styles.tile} />
        </Animated.View>
        <ThemedText variant="h1" align="center" style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText color="textMuted" align="center" style={styles.body}>
          {body}
        </ThemedText>
      </View>
      <Button style={registration ? auth.submit : undefined} iconRight={registration ? 'arrowRight' : undefined} title={action} onPress={onAction} loading={loading} />
    </View>
  );
}
