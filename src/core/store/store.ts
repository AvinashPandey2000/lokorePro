import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import {
  createMigrate,
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import type { MigrationManifest, PersistedState } from 'redux-persist';

import { availabilitySlice } from './availabilitySlice';
import { preferencesSlice } from './preferencesSlice';
import { sessionSlice } from './sessionSlice';

// One store for shared client-owned state (FUNCTIONALITY_RULES §9). Server data
// and its loading/error state belong to TanStack Query, never here.

export const rootReducer = combineReducers({
  session: sessionSlice.reducer,
  preferences: preferencesSlice.reducer,
  availability: availabilitySlice.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Bump with a migration whenever a persisted shape changes. */
export const PERSIST_VERSION = 1;

const migrations: MigrationManifest = {
  1: (state: PersistedState) => state,
};

// Jest injects `jest` into every module it transforms. The watchdog timer that
// lifts a wedged AsyncStorage read would otherwise outlive the test run.
const isTestEnv = typeof jest !== 'undefined';

const persistedReducer = persistReducer(
  {
    key: 'root',
    version: PERSIST_VERSION,
    storage: AsyncStorage,
    // Only non-sensitive device preferences. Session metadata is rebuilt from
    // the secure-store token on launch, never restored from disk.
    whitelist: ['preferences'],
    migrate: createMigrate(migrations, { debug: false }),
    timeout: isTestEnv ? 0 : 5000,
  },
  rootReducer,
);

export const createAppStore = () =>
  configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          // redux-persist's own lifecycle actions carry functions by design.
          ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        },
      }),
  });

export const store = createAppStore();
export const persistor = persistStore(store);

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
