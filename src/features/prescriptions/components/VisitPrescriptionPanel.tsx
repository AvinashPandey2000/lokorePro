import { useState } from 'react';
import { View } from 'react-native';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { QueryState } from '@/components/QueryState';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import type { LocalePair } from '@/core/i18n';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center, Visit } from '@/features/appointments/api/providerService';
import { useVisitStyles } from '@/features/appointments/components/VisitFacts';
import { useRights } from '@/features/provider/portalHooks';
import { useIsOnline } from '@/hooks/useIsOnline';
import { saveFeedback } from '@/utils/haptics';
import { validPrescription } from '../api/visitPrescription';
import type { Medication, PrescriptionInput, VisitPrescription } from '../api/visitPrescription';
import { useVisitPrescription } from '../visitHooks';

const fields: readonly [keyof Medication, LocalePair][] = [
  ['name', ['Médicament', 'Medication']],
  ['dosage', ['Dosage', 'Dosage']],
  ['frequency', ['Fréquence', 'Frequency']],
  ['duration', ['Durée', 'Duration']],
  ['instructions', ['Instructions', 'Instructions']],
];
const blank = (): Medication => ({ name: '', dosage: '', frequency: '', duration: '', instructions: '' });
interface EditState {
  previous: VisitPrescription | null;
  draft: PrescriptionInput;
  review: boolean;
}
function Summary({ draft }: { draft: PrescriptionInput }) {
  const { pick } = useLocale();
  const styles = useVisitStyles();
  return (
    <View style={styles.group}>
      {draft.diagnosis ? (
        <ThemedText>{pick(['Diagnostic', 'Diagnosis']) + ' · ' + draft.diagnosis}</ThemedText>
      ) : null}
      {draft.medications.map((item, index) => (
        <View key={index} style={styles.compact}>
          <ThemedText variant="title">{index + 1 + '. ' + item.name}</ThemedText>
          {fields
            .slice(1)
            .map(([key, label]) =>
              item[key] ? <ThemedText key={key}>{pick(label) + ' · ' + item[key]}</ThemedText> : null,
            )}
        </View>
      ))}
      {draft.notes ? <ThemedText>{'Notes · ' + draft.notes}</ThemedText> : null}
    </View>
  );
}
export function VisitPrescriptionPanel({ visit, center }: { visit: Visit; center: Center }) {
  const { t, pick } = useLocale();
  const online = useIsOnline();
  const styles = useVisitStyles();
  const rights = useRights(center.associationId);
  const { prescription, save } = useVisitPrescription({ centerId: center.centerId, appointmentId: visit.id });
  const [edit, setEdit] = useState<EditState | null>(null);
  const draft = edit?.draft;
  const update = (patch: Partial<PrescriptionInput>) =>
    setEdit(current => (current ? { ...current, draft: { ...current.draft, ...patch } } : null));
  const cancel = () => {
    setEdit(null);
    save.reset();
  };
  const conflict =
    edit &&
    (edit.previous?.id !== prescription.data?.id ||
      edit.previous?.updatedAt !== prescription.data?.updatedAt);
  const editable = rights.data?.canPrescribe === true && !rights.isError;
  return (
    <Card style={styles.group}>
      <ThemedText variant="title">{t('mobile.titleRx')}</ThemedText>
      <QueryState query={prescription} layout="details">
        {existing => (
          <>
            {!edit || !draft ? (
              <>
                {existing ? (
                  <Summary draft={existing} />
                ) : (
                  <ThemedText color="textMuted">
                    {pick([
                      'Aucune ordonnance pour ce rendez-vous.',
                      'No prescription for this appointment.',
                    ])}
                  </ThemedText>
                )}
                <QueryState query={rights} layout="field">
                  {() =>
                    editable ? (
                      <Button
                        title={
                          existing
                            ? pick(['Modifier l’ordonnance', 'Edit prescription'])
                            : pick(['Rédiger une ordonnance', 'Write prescription'])
                        }
                        onPress={() => {
                          save.reset();
                          setEdit({
                            previous: existing,
                            draft: existing
                              ? {
                                  notes: existing.notes,
                                  diagnosis: existing.diagnosis,
                                  medications: existing.medications,
                                }
                              : { notes: '', diagnosis: '', medications: [blank()] },
                            review: false,
                          });
                        }}
                      />
                    ) : (
                      <Banner
                        tone="info"
                        message={pick([
                          'Prescription non autorisée dans ce centre.',
                          'Prescribing is unavailable at this centre.',
                        ])}
                      />
                    )
                  }
                </QueryState>
                {save.isSuccess ? (
                  <Banner tone="success" message={pick(['Ordonnance enregistrée', 'Prescription saved'])} />
                ) : null}
              </>
            ) : (
              <>
                {edit.review ? (
                  <Summary draft={draft} />
                ) : (
                  <>
                    <TextField
                      label={pick(['Diagnostic', 'Diagnosis'])}
                      value={draft.diagnosis}
                      maxLength={2000}
                      multiline
                      autoCorrect={false}
                      onChangeText={diagnosis => update({ diagnosis })}
                    />
                    {draft.medications.map((item, index) => (
                      <View style={styles.compact} key={index}>
                        {fields.map(([key, label]) => (
                          <TextField
                            key={key}
                            label={pick(label) + ' ' + (index + 1)}
                            value={item[key]}
                            autoCorrect={false}
                            autoComplete="off"
                            onChangeText={value =>
                              update({
                                medications: draft.medications.map((row, i) =>
                                  i === index ? { ...row, [key]: value } : row,
                                ),
                              })
                            }
                          />
                        ))}
                        {draft.medications.length > 1 ? (
                          <Button
                            variant="dangerSoft"
                            title={pick(['Retirer ce médicament', 'Remove medication'])}
                            onPress={() =>
                              update({ medications: draft.medications.filter((_, i) => i !== index) })
                            }
                          />
                        ) : null}
                      </View>
                    ))}
                    <Button
                      variant="secondary"
                      iconLeft="plus"
                      title={pick(['Ajouter un médicament', 'Add medication'])}
                      onPress={() => update({ medications: [...draft.medications, blank()] })}
                    />
                    <TextField
                      label="Notes"
                      value={draft.notes}
                      maxLength={2000}
                      multiline
                      autoCorrect={false}
                      onChangeText={notes => update({ notes })}
                    />
                  </>
                )}
                <Banner
                  message={
                    conflict
                      ? pick([
                          'Ordonnance modifiée. Revenez à la version actuelle.',
                          'Prescription changed. Cancel to view the latest version.',
                        ])
                      : !online
                        ? t('errors.offlineBanner')
                        : save.isError || !editable
                          ? t('errors.actionFailed')
                          : null
                  }
                />
                <Button
                  title={
                    edit.review ? t('common.save') : pick(['Vérifier l’ordonnance', 'Review prescription'])
                  }
                  loading={save.isPending}
                  disabled={
                    !online ||
                    !editable ||
                    !!conflict ||
                    !validPrescription(draft) ||
                    prescription.isFetching ||
                    prescription.isError ||
                    (!!existing &&
                      draft.diagnosis === existing.diagnosis &&
                      draft.notes === existing.notes &&
                      JSON.stringify(draft.medications) === JSON.stringify(existing.medications))
                  }
                  onPress={() => {
                    if (!edit.review) setEdit({ ...edit, review: true });
                    else if (!save.isPending)
                      save.mutate({ draft, previous: edit.previous }, saveFeedback(() => setEdit(null)));
                  }}
                />
                <Button
                  variant="secondary"
                  title={edit.review ? t('common.back') : t('common.cancel')}
                  disabled={save.isPending}
                  onPress={() => (edit.review ? setEdit({ ...edit, review: false }) : cancel())}
                />
              </>
            )}
          </>
        )}
      </QueryState>
    </Card>
  );
}
