import { useDispatch, useSelector } from 'react-redux';

import type { AppDispatch, RootState } from './store';

/** Use these instead of the bare react-redux hooks so types flow everywhere. */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const selectSessionStatus = (state: RootState) => state.session.status;
export const selectIsSignedIn = (state: RootState) => state.session.status === 'signedIn';
export const selectUserId = (state: RootState) => state.session.userId;
export const selectLastSignOutReason = (state: RootState) => state.session.lastSignOutReason;
export const selectLanguage = (state: RootState) => state.preferences.language;
export const selectHasSeenIntro = (state: RootState) => state.preferences.hasSeenIntro;
export const selectAvailable = (state: RootState) => state.availability.available;
