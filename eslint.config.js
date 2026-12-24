// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*', 'coverage/*', 'expo-env.d.ts'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Patient data must never reach the device log; use `logger` from
      // src/core/logging, which redacts and is silent in release builds.
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-empty': ['error', { allowEmptyCatch: false }],
      '@typescript-eslint/ban-ts-comment': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**', 'src/test-utils/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'TSAsExpression > TSAsExpression.expression[typeAnnotation.type="TSUnknownKeyword"]',
          message: 'Narrow unknown input before using it.' },
        { selector: 'CallExpression[callee.object.name="Alert"][callee.property.name="alert"][arguments.0.type="Literal"]',
          message: 'Translate alert titles with i18next.' },
        { selector: 'Literal[value=/bit\\.ly\\/|tinyurl\\.com\\/|goo\\.gl\\//i]',
          message: 'Use a canonical URL through safeOpenURL.' },
      ],
    },
  },
  {
    files: ['src/{app,components,features}/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: [
        { name: 'axios', message: 'Use a service backed by @/core/api/client.' },
        { name: 'react-native-config', message: 'Read @/core/config/env.' },
        { name: 'moment', message: 'Use @/utils/dateTime.' },
        { name: '@react-native-community/netinfo', message: 'Use @/hooks/useIsOnline.' },
        { name: 'expo-secure-store', message: 'Use @/core/storage/secureStorage.' },
        { name: '@react-native-async-storage/async-storage', message: 'Use the shared storage layer.' },
        { name: 'react-native', importNames: ['KeyboardAvoidingView'], message: 'Use ScreenContainer.' },
      ] }],
    },
  },
  {
    files: ['scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['src/core/logging/logger.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    // Tests load modules inside jest.isolateModules / jest.mock factories,
    // which require CommonJS `require`.
    files: ['**/__tests__/**', 'jest.setup.ts'],
    rules: { 'no-console': 'off', '@typescript-eslint/no-require-imports': 'off' },
  },
]);
