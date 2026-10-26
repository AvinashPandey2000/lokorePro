import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { AppHeader } from '@/components/AppHeader';
import { EmptyState } from '@/components/EmptyState';
import { useLocale } from '@/core/i18n/useLocale';
import { SAFE_WEBVIEW_PROPS } from '@/utils/webViewSafety';
import { validateUrl } from '@/utils/validators';
import { makeStyles, useTheme } from '@/theme';

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.card },
  body: { flex: 1 },
  loader: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
}));

/** In-app browser for terms/privacy pages. The URL param is untrusted: http(s) only. */
export default function WebViewScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLocale();
  const { url, title } = useLocalSearchParams<{ url?: string; title?: string }>();
  const [loading, setLoading] = useState(true);
  const safeUrl = url && !validateUrl(url) ? url : null;

  return (
    <SafeAreaView style={styles.root}>
      <AppHeader
        title={title ?? ''}
        onBack={() => router.back()}
        backLabel={t('common.back')}
        menuLabel={t('mobile.openMenu')}
        bellLabel={t('mobile.titleNotifs')}
      />
      <View style={styles.body}>
        {safeUrl ? (
          <>
            <WebView
              {...SAFE_WEBVIEW_PROPS}
              originWhitelist={[...SAFE_WEBVIEW_PROPS.originWhitelist]}
              onShouldStartLoadWithRequest={(request) => /^(https?:|about:blank)/i.test(request.url)}
              source={{ uri: safeUrl }}
              onLoadEnd={() => setLoading(false)}
            />
            {loading ? (
              <View style={styles.loader} accessibilityLabel={t('common.loading')}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
              </View>
            ) : null}
          </>
        ) : (
          <EmptyState icon="alertCircle" title={t('errors.linkUnavailableTitle')} message={t('errors.linkFailedBody')} />
        )}
      </View>
    </SafeAreaView>
  );
}
