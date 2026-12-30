import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { SectionHeader } from '@/components/SectionHeader';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InfoRow } from '@/components/InfoRow';
import { FluidGrid } from '@/components/FluidGrid';
import { PaymentTimingField } from './PaymentTimingField';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useIsOnline } from '@/hooks/useIsOnline';
import { saveFeedback } from '@/utils/haptics';
import type { Visit } from '../api/providerService';
import { useSaveVisit } from '../providerHooks';
import { paymentTimings, useVisitStyles } from './VisitFacts';

export function VisitDetails({ visit, editable }: { visit: Visit; editable: boolean }) {
  const { pick, t } = useLocale();
  const styles = useVisitStyles();
  const online = useIsOnline();
  const save = useSaveVisit(visit.centerId);
  const [draft, setDraft] = useState<Pick<Visit, 'notes' | 'paymentTiming'> | null>(null);
  const timing = pick(['Moment du paiement', 'Payment timing']);
  const labels = {
    pre: pick(paymentTimings.pre),
    post: pick(paymentTimings.post),
    none: pick(paymentTimings.none),
  };
  const changes: Partial<Pick<Visit, 'notes' | 'paymentTiming'>> = {};
  if (draft && draft.notes !== visit.notes) changes.notes = draft.notes;
  if (draft && draft.paymentTiming !== visit.paymentTiming) changes.paymentTiming = draft.paymentTiming;
  const dirty = Object.keys(changes).length > 0;
  return (
    <>
      <Card style={draft && editable ? styles.group : styles.compact}>
        <SectionHeader
          title={pick(['Notes et paiement', 'Notes and payment'])}
          actionLabel={editable && !draft ? pick(['Modifier', 'Edit']) : undefined}
          onActionPress={() => {
            save.reset();
            setDraft({ notes: visit.notes, paymentTiming: visit.paymentTiming });
          }}
        />
        {draft && editable ? (
          <>
            <TextField
              label="Notes"
              placeholder={pick(['Ajouter une note au rendez-vous', 'Add an appointment note'])}
              helper={pick(['Visibles par le personnel du centre.', 'Visible to center staff.'])}
              autoComplete="off"
              spellCheck={false}
              multiline
              maxLength={2000}
              value={draft.notes}
              disabled={save.isPending}
              autoCorrect={false}
              onChangeText={notes => setDraft({ ...draft, notes })}
            />
            <PaymentTimingField
              disabled={save.isPending}
              value={draft.paymentTiming ?? 'none'}
              onChange={value => {
                if (!save.isPending) setDraft({ ...draft, paymentTiming: value === 'none' ? null : value });
              }}
            />
            <Banner
              message={!online ? t('errors.offlineBanner') : save.isError ? t('errors.actionFailed') : null}
            />
            <FluidGrid tabletCols={2}>
              <Button
                paired
                title={t('common.cancel')}
                variant="secondary"
                disabled={save.isPending}
                onPress={() => setDraft(null)}
              />
              <Button
                paired
                title={t('common.save')}
                iconLeft="check"
                loading={save.isPending}
                disabled={!dirty || !online}
                onPress={() => {
                  if (dirty && !save.isPending)
                    save.mutate(
                      { kind: 'details', id: visit.id, changes },
                      saveFeedback(() => setDraft(null)),
                    );
                }}
              />
            </FluidGrid>
          </>
        ) : (
          <>
            <InfoRow
              icon="cash"
              label={timing}
              value={labels[visit.paymentTiming ?? 'none']}
              last={!visit.notes}
            />
            {visit.notes ? <InfoRow icon="fileText" label="Notes" value={visit.notes} last /> : null}
          </>
        )}
      </Card>
      {visit.history?.length ? (
        <Card style={styles.controls}>
          <SectionHeader title={pick(['Historique', 'History'])} />
          {visit.history.map((row, i) => (
            <View key={row.id} style={[styles.identity, i > 0 && styles.divider]}>
              <Icon name="history" color="primaryStrong" />
              <View style={styles.flex}>
                <ThemedText weight="medium">{row.event}</ThemedText>
                <ThemedText variant="label" color="textMuted">
                  {new Date(row.createdAt).toLocaleString(pick(['fr-FR', 'en-GB']), {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </ThemedText>
              </View>
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}
