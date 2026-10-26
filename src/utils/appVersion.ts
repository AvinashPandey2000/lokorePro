import * as Application from 'expo-application';
import { Platform } from 'react-native';

import { env } from '@/core/config/env';

import { safeOpenURL } from './safeOpenURL';

// Once an old build is in users' hands, the only way to retire it is a check it
// performs itself. The backend decides what is too old (see `checkForUpdate`),
// not a constant baked into a client that shipped before the problem existed.
// No in-app-update SDK: the store link works on both platforms with no native
// dependency.

/** Compares dotted numeric versions. Returns -1, 0 or 1 like a sort comparator. */
export const compareVersions = (a: string, b: string): number => {
  const parse = (value: string): number[] =>
    value
      .trim()
      .split('.')
      .map((part) => Number.parseInt(part, 10) || 0);
  const left = parse(a);
  const right = parse(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    // Missing segments are zero, so "1.2" and "1.2.0" compare equal.
    const l = left[i] ?? 0;
    const r = right[i] ?? 0;
    if (l !== r) {
      return l > r ? 1 : -1;
    }
  }
  return 0;
};

/** The version string shown in the stores, e.g. "1.4.2". */
export const getAppVersion = (): string => Application.nativeApplicationVersion ?? '0.0.0';

/** The build number — what actually increments per upload. */
export const getBuildNumber = (): string => Application.nativeBuildVersion ?? '0';

export type UpdateRequirement = 'none' | 'optional' | 'required';

export interface VersionPolicy {
  /** Below this, the app must not be usable. */
  minimumSupportedVersion?: string;
  /** The newest version in the stores. */
  latestVersion?: string;
}

export const evaluateUpdateRequirement = (
  currentVersion: string,
  { minimumSupportedVersion, latestVersion }: VersionPolicy,
): UpdateRequirement => {
  if (minimumSupportedVersion && compareVersions(currentVersion, minimumSupportedVersion) < 0) {
    return 'required';
  }
  if (latestVersion && compareVersions(currentVersion, latestVersion) < 0) {
    return 'optional';
  }
  return 'none';
};

export const getStoreUrl = (): string => {
  if (Platform.OS === 'ios') {
    // `?mt=8` opens the App Store app rather than the web page.
    return env.iosAppStoreId
      ? `https://apps.apple.com/app/id${env.iosAppStoreId}?mt=8`
      : 'https://apps.apple.com';
  }
  const packageName = Application.applicationId ?? 'com.loktore.doctor.app';
  return `https://play.google.com/store/apps/details?id=${packageName}`;
};

/** Host-pinned so a bad config cannot redirect it. */
export const openStoreListing = (): Promise<boolean> =>
  safeOpenURL(getStoreUrl(), { allowedHosts: ['apps.apple.com', 'play.google.com'] });

/**
 * Never throws and never blocks startup: a version check that fails closed
 * would make an unreachable backend look like a broken app.
 */
export const checkForUpdate = async (
  fetchPolicy: () => Promise<VersionPolicy>,
): Promise<UpdateRequirement> => {
  try {
    return evaluateUpdateRequirement(getAppVersion(), await fetchPolicy());
  } catch {
    return 'none';
  }
};
