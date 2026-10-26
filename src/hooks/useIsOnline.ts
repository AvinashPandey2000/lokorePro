import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

// Burkina Faso's mobile coverage makes being offline routine, so screens say
// "you are offline" instead of a generic failure. `isInternetReachable` is
// preferred over `isConnected` (a captive-portal Wi-Fi reports connected while
// nothing can load); it is null until the first probe, treated as online so the
// UI does not flash an offline banner at startup.

export const useIsOnline = (): boolean => {
  const [online, setOnline] = useState(true);
  useEffect(
    () =>
      NetInfo.addEventListener((state) => {
        setOnline(state.isConnected !== false && state.isInternetReachable !== false);
      }),
    [],
  );
  return online;
};
