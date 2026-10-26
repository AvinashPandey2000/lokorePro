import { Component } from 'react';
import type { ComponentType, ErrorInfo, ReactNode } from 'react';
import { ScrollView } from 'react-native';

import { t } from '@/core/i18n';
import { captureException } from '@/core/logging/crashReporting';
import { logger } from '@/core/logging/logger';
import { makeStyles } from '@/theme';

import { Button } from './Button';
import { ThemedText } from './ThemedText';

// React Native has no recovery from a render error: unhandled, React unmounts
// the whole tree and the user is left on a blank screen. Sentry's global handler
// does not see render errors either, so without a boundary the most visible
// crash class has no telemetry.
//
// <RootErrorBoundary> wraps the app; <ScreenErrorBoundary> isolates a high-risk
// screen so a malformed record costs a "go back", not the session.

interface FallbackProps {
  error: Error;
  resetError: () => void;
  screenName?: string;
}

const useStyles = makeStyles((theme) => ({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  devError: {
    alignSelf: 'stretch',
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.dangerSurface,
  },
}));

function Fallback({ error, resetError, screenName }: FallbackProps) {
  const styles = useStyles();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ThemedText variant="h2" align="center">
        {t('errors.unexpectedTitle')}
      </ThemedText>
      <ThemedText color="textBody" align="center">
        {t('errors.unexpectedBody')}
      </ThemedText>
      {/* The raw message can contain record ids and field values: dev only. */}
      {__DEV__ ? (
        <ThemedText variant="caption" color="danger" style={styles.devError}>
          {screenName ? `[${screenName}] ` : ''}
          {error.message}
        </ThemedText>
      ) : null}
      <Button title={t('common.retry')} onPress={resetError} fullWidth={false} />
    </ScrollView>
  );
}

interface Props {
  children: ReactNode;
  screenName?: string;
}

interface State {
  error: Error | null;
}

/** A class because getDerivedStateFromError/componentDidCatch have no hook form. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const screenName = this.props.screenName ?? 'root';
    logger.error(`Render error in ${screenName}`, error);
    captureException(error, { screenName, componentStack: info.componentStack ?? undefined });
  }

  resetError = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <Fallback error={error} resetError={this.resetError} screenName={this.props.screenName} />;
  }
}

export const RootErrorBoundary = ({ children }: { children: ReactNode }) => (
  <ErrorBoundary screenName="root">{children}</ErrorBoundary>
);

export function withScreenErrorBoundary<P extends object>(Screen: ComponentType<P>, screenName: string): ComponentType<P> {
  function Wrapped(props: P) {
    return (
      <ErrorBoundary screenName={screenName}>
        <Screen {...props} />
      </ErrorBoundary>
    );
  }
  Wrapped.displayName = `withScreenErrorBoundary(${screenName})`;
  return Wrapped;
}
