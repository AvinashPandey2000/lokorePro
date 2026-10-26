// Expo inlines these at build time (see src/core/config/env.ts). Declared here
// instead of pulling in @types/node, which would leak Node globals into app code.
declare const process: {
  env: {
    EXPO_PUBLIC_API_BASE_URL?: string;
    EXPO_PUBLIC_IMAGE_BASE_URL?: string;
    EXPO_PUBLIC_SENTRY_DSN?: string;
    EXPO_PUBLIC_APP_ENV?: string;
    EXPO_PUBLIC_APP_COUNTRY?: string;
    EXPO_PUBLIC_IOS_APP_STORE_ID?: string;
    EXPO_PUBLIC_IDLE_LOGOUT_MINUTES?: string;
    EXPO_PUBLIC_CRYPTO_SECRET?: string;
    EXPO_PUBLIC_AUTH_MODE?: string;
    NODE_ENV?: string;
    /** Build-time only (app.config.ts): enables Sentry source-map upload. */
    SENTRY_ORG?: string;
    SENTRY_PROJECT?: string;
    /** Test-only: makes Expo Router load route modules synchronously. */
    EXPO_ROUTER_IMPORT_MODE?: string;
  };
};
