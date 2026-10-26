import { View } from 'react-native';

import { TextLink } from '@/components/TextLink';
import { ThemedText } from '@/components/ThemedText';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.lg },
}));

/** "Already have an account? Sign in" style footer. */
export function AuthFooterLink({ prompt, label, onPress }: { prompt: string; label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <ThemedText color="textMuted">{prompt}</ThemedText>
      <TextLink label={label} onPress={onPress} variant="body" />
    </View>
  );
}
