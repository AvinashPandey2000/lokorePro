/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import plist from '@expo/plist';
import config from '../app.config';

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
