import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

import type { SupportedLanguage } from '../i18n';

// Device preferences that survive restart and sign-out. Persisted (see
// `persist.ts`) — keep it free of anything sensitive.

export interface PreferencesState {
  /** Null until the user picks one; startup then uses the device locale. */
  language: SupportedLanguage | null;
  /** Once the intro has been completed it is not replayed on every signed-out launch. */
  hasSeenIntro: boolean;
}

const initialState: PreferencesState = {
  language: null,
  hasSeenIntro: false,
};

export const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    languageChanged: (state, action: PayloadAction<SupportedLanguage>) => {
      state.language = action.payload;
    },
    introCompleted: (state) => {
      state.hasSeenIntro = true;
    },
  },
});

export const { languageChanged, introCompleted } = preferencesSlice.actions;
