import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { TextLink } from '@/components/TextLink';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

const documents = ['terms', 'privacy'] as const;
type Document = (typeof documents)[number];

interface Props {
  accepted: boolean;
  error: boolean;
  onChange: (value: boolean) => void;
}

const useStyles = makeStyles(theme => ({
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: theme.spacing.md },
}));

/** The end-of-document action stays inside the scrollable sheet, including at large text sizes. */
export function RegistrationPolicies({ accepted, error, onChange }: Props) {
  const styles = useStyles();
  const { t } = useLocale();
  const [tab, setTab] = useState<Document | null>(null);
  const [reviewed, setReviewed] = useState({ terms: false, privacy: false });
  const close = () => setTab(null);
  const open = () => setTab(reviewed.terms ? 'privacy' : 'terms');
  return (
    <View>
      <View style={styles.links}>
        {documents.map(key => (
          <TextLink key={key} label={t('registration.' + key)} onPress={() => setTab(key)} />
        ))}
      </View>
      <Checkbox
        label={t('auth.acceptTermsLabel')}
        checked={accepted}
        error={error}
        onChange={value => value ? open() : onChange(false)}
      />
      {tab ? (
        <Sheet key={tab} visible title={t('registration.review')} closeLabel={t('common.close')} onClose={close}>
          <Segmented<Document>
            size="sm"
            options={documents.map(key => ({ key, label: t('registration.' + key) }))}
            value={tab}
            onChange={setTab}
            accessibilityLabel={t('registration.review')}
          />
          <ThemedText variant="label" color="textMuted">{t('registration.preview')}</ThemedText>
          <ThemedText>{t('registration.' + tab + 'Intro')}</ThemedText>
          <ThemedText>{t('registration.' + tab + 'Details')}</ThemedText>
          <Button
            variant="secondary"
            title={t(reviewed[tab] ? 'registration.reviewed' : 'registration.markRead')}
            disabled={reviewed[tab]}
            onPress={() => {
              setReviewed(current => ({ ...current, [tab]: true }));
              if (!reviewed[tab === 'terms' ? 'privacy' : 'terms']) setTab(tab === 'terms' ? 'privacy' : 'terms');
            }}
          />
          <Button
            title={t('registration.accept')}
            disabled={!reviewed.terms || !reviewed.privacy}
            onPress={() => {
              onChange(true);
              close();
            }}
          />
        </Sheet>
      ) : null}
    </View>
  );
}
