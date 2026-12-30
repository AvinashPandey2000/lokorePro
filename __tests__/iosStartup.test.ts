/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import plist from '@expo/plist';
import config from '../app.config';

test('the doctor launch artwork covers the entire iOS window in either appearance', () => {
  expect(config.plugins).toContainEqual([
    'expo-splash-screen',
    expect.objectContaining({
      ios: expect.objectContaining({
        image: './assets/images/splash-theme.png',
        resizeMode: 'cover',
        enableFullScreenImage_legacy: true,
      }),
    }),
  ]);

  const storyboard = readFileSync(join(__dirname, '../ios/LoktorePro/SplashScreen.storyboard'), 'utf8');
  expect(storyboard).toContain('contentMode="scaleAspectFill"');
  for (const edge of ['top', 'bottom', 'leading', 'trailing']) {
    expect(storyboard).toContain(`firstItem="EXPO-SplashScreen" firstAttribute="${edge}"`);
  }
});

test('iOS uses the Expo scene delegate on both fresh prebuilds and the checked-in target', () => {
  expect(config.plugins).toContainEqual([
    'expo-build-properties',
    expect.objectContaining({ ios: expect.objectContaining({ enableSceneSupport: true }) }),
  ]);

  const target = join(__dirname, '../ios/LoktorePro');
  const info = plist.parse(readFileSync(join(target, 'Info.plist'), 'utf8'));
  expect(info).toMatchObject({
    UIApplicationSceneManifest: {
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          { UISceneDelegateClassName: 'EXExpoAppSceneDelegate' },
        ],
      },
    },
  });
  const delegate = readFileSync(join(target, 'AppDelegate.swift'), 'utf8');
  expect(delegate).toContain('ExpoReactNativeFactoryProvider');
  expect(delegate).not.toContain('factory.startReactNative(');
});
