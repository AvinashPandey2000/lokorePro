import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { SkeletonList } from '@/components/Skeleton';
import { AppHeader } from '@/components/AppHeader';
import { EmptyState } from '@/components/EmptyState';
import { useLocale } from '@/core/i18n/useLocale';
import { allowLegalNavigation, isLegalPage, SAFE_WEBVIEW_PROPS } from '@/utils/webViewSafety';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  body: { flex: 1 },
  loader: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, padding: theme.spacing.lg, backgroundColor: theme.colors.background, overflow: 'hidden' },
}));

/** In-app browser for terms/privacy pages. The URL param is untrusted: Loktore HTTPS only. */
export default function WebViewScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const { url, title } = useLocalSearchParams<{ url?: string; title?: string }>();
  const [loading, setLoading] = useState(true);
  const safeUrl = isLegalPage(url) ? url : null;

  return (
    <View style={styles.root}>
      <AppHeader
        title={typeof title === 'string' ? title : ''}
        onBack={() => router.back()}
        backLabel={t('common.back')}
        menuLabel={t('mobile.openMenu')}
        bellLabel={t('mobile.titleNotifs')}
      />
      <SafeAreaView style={styles.body} edges={['left', 'right', 'bottom']}>
        {safeUrl ? (
          <>
            <WebView
              testID="legal-document"
              {...SAFE_WEBVIEW_PROPS}
              // react-native-webview hands unmatched schemes to Linking automatically.
              // Route every scheme through the strict callback so none escape the app.
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={allowLegalNavigation}
              source={{ uri: safeUrl }}
              onLoadEnd={() => setLoading(false)}
            />
            {loading ? (
              <View style={styles.loader} pointerEvents="none">
                <SkeletonList layout="document" />
              </View>
            ) : null}
          </>
        ) : (
          <EmptyState icon="alertCircle" title={t('errors.linkUnavailableTitle')} message={t('errors.linkFailedBody')} />
        )}
      </SafeAreaView>
    </View>
  );
}
