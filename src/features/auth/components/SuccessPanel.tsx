import { View } from 'react-native';

import { Button } from '@/components/Button';
import { IconTile } from '@/components/IconTile';
import { ThemedText } from '@/components/ThemedText';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  content: { alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xl },
  action: { alignSelf: 'stretch', marginTop: theme.spacing.md },
}));

export interface SuccessPanelProps {
  title: string;
  body: string;
  action: string;
  onAction: () => void;
  loading?: boolean;
}

/** Centred success confirmation with one action. */
export function SuccessPanel({ title, body, action, onAction, loading = false }: SuccessPanelProps) {
  const styles = useStyles();
  return (
    <View style={styles.content}>
      <IconTile icon="checkCircle" size={88} round />
      <ThemedText variant="h1" align="center">
        {title}
      </ThemedText>
      <ThemedText color="textMuted" align="center">
        {body}
      </ThemedText>
      <View style={styles.action}>
        <Button title={action} onPress={onAction} loading={loading} />
      </View>
    </View>
  );
}
