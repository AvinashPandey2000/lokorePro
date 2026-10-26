import { useTranslation } from 'react-i18next';
import type { StyleProp, ViewStyle } from 'react-native';

import { APP_ERROR_MESSAGE_KEYS, toAppError } from '@/core/api/appError';

import { Button } from './Button';
import { EmptyState } from './EmptyState';

export interface ErrorStateProps {
  /** Any thrown value; it is normalised and mapped to plain-language text. */
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Full-content error for a failed screen/data load, with a Retry action (DESIGN_RULES §6). */
export function ErrorState({ error, onRetry, retrying = false, style }: ErrorStateProps) {
  const { t } = useTranslation();
  const appError = toAppError(error);
  const offline = appError.isConnectivity;
  return (
    <EmptyState
      icon={offline ? 'wifiOff' : 'alertCircle'}
      title={t(offline ? 'errors.networkTitle' : 'errors.unexpectedTitle')}
      message={t(APP_ERROR_MESSAGE_KEYS[appError.kind])}
      action={onRetry ? <Button title={t('common.retry')} variant="secondary" onPress={onRetry} loading={retrying} /> : undefined}
      style={style}
    />
  );
}
