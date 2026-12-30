import type { ExpoConfig } from 'expo/config';

// Native identity and behaviour carried over from the bare RN project
// (loktore-pro): same bundle id / package, so this build replaces that app in
// the stores rather than shipping as a second one.
const BUNDLE_ID = 'com.loktore.doctor.app';
const BRAND = '#107ACC';

const COMMISSIONER_FONTS = [
  'Thin',
  'ExtraLight',
  'Light',
  'Regular',
  'Medium',
  'SemiBold',
  'Bold',
  'ExtraBold',
  'Black',
].map((weight) => `./assets/fonts/Commissioner-${weight}.ttf`);

// Source-map upload needs a Sentry org/project. Until they exist the plugin is
// left out so local and CI builds do not fail in the bundle phase; the SDK is
// still autolinked and reports crashes at runtime when a DSN is configured.
const sentryOrg = process.env.SENTRY_ORG;
const sentryProject = process.env.SENTRY_PROJECT;
const sentryPlugin: NonNullable<ExpoConfig['plugins']> =
  sentryOrg && sentryProject ? [['@sentry/react-native', { organization: sentryOrg, project: sentryProject }]] : [];

const config: ExpoConfig = {
  name: 'Loktore Pro',
  slug: 'loktoredoctor',
  scheme: 'loktorepro',
  version: '1.1',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    buildNumber: '1',
    supportsTablet: true,
    requireFullScreen: true,
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      // Cleartext stays blocked; only the Metro dev server on the LAN is allowed.
      NSAppTransportSecurity: {
        NSAllowsArbitraryLoads: false,
        NSAllowsLocalNetworking: true,
      },
    },
  },
  android: {
    package: BUNDLE_ID,
    versionCode: 6,
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon-foreground.png',
      backgroundColor: BRAND,
    },
    // Needed by expo-notifications for FCM device tokens.
    googleServicesFile: './google-services.json',
    allowBackup: false,
    permissions: ['android.permission.POST_NOTIFICATIONS'],
    // System screenshots and recordings do not require gallery access.
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        backgroundColor: BRAND,
        ios: {
          image: './assets/images/splash-theme.png',
          resizeMode: 'cover',
          enableFullScreenImage_legacy: true,
        },
        android: {
          // Keep the transparent wordmark inside Android's circular launch mask.
          image: './assets/images/loctoreLogo2.png',
          imageWidth: 176,
          resizeMode: 'contain',
          dark: { image: './assets/images/loctoreLogo2.png', backgroundColor: '#00264C' },
        },
      },
    ],
    ['expo-font', { fonts: COMMISSIONER_FONTS }],
    '@react-native-community/datetimepicker',
    'expo-localization',
    'expo-image',
    [
      'expo-image-picker',
      {
        photosPermission:
          'Loktore Pro needs access to your photos so you can attach documents and a profile picture.',
        cameraPermission:
          'Loktore Pro needs the camera so you can photograph documents and prescriptions.',
        microphonePermission: false,
      },
    ],
    [
      'expo-notifications',
      {
        color: BRAND,
        defaultChannel: 'default',
        enableBackgroundRemoteNotifications: true,
      },
    ],
    [
      'expo-build-properties',
      {
        android: { usesCleartextTraffic: false },
        ios: { enableSceneSupport: true },
      },
    ],
    ...sentryPlugin,
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
