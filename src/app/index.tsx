import { Redirect } from 'expo-router';

import { selectHasSeenIntro, selectIsSignedIn, useAppSelector } from '@/core/store/hooks';

/** Entry point and guard anchor: sends each session state to its first screen. */
export default function Index() {
  const signedIn = useAppSelector(selectIsSignedIn);
  const hasSeenIntro = useAppSelector(selectHasSeenIntro);
  if (signedIn) return <Redirect href="/dashboard" />;
  return <Redirect href={hasSeenIntro ? '/login' : '/welcome'} />;
}
