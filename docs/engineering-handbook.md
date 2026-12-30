# Loktore Doctor engineering handbook

## Where changes belong

Keep screen files focused on layout, navigation and events. When splitting a screen, type the props, service payload, hook result and model together. Search for consumers before editing a shared component. Prefer @/ for shared imports and relative paths within a feature.

| Concern | Doctor app implementation |
| --- | --- |
| Session entry and protected routes | `src/app/_layout.tsx` and `src/app/index.tsx` |
| Server state | Feature services, query keys and hooks under `src/features`, [ADR 0001](adr/0001-react-query-scope.md) |
| HTTP, configuration and connectivity | `src/core/api/client.ts`, `src/core/config/env.ts`, `src/hooks/useIsOnline.ts` |
| Shared client state | `src/core/store`, narrow selectors and memoized derived values |
| Credentials and preferences | `src/core/storage/secureStorage.ts` and the preferences persistence whitelist |
| Dates, phone numbers and timing | `src/utils/dateTime.ts`, `src/utils/phone.ts`, `src/constants/timings.ts` |
| Navigation from messages | [Notification setup](notifications/setup.md) |
| Web and external links | `src/utils/webViewSafety.ts`, `src/utils/safeOpenURL.ts` |
| UI | `src/theme`, `src/components` and [CMS layout guide](mobile-cms-ui.md) |
| Copy | `src/core/i18n/translations/{en,fr}.json` |
| Diagnostics | `src/core/logging/logger.ts` and `src/core/logging/sentryScrub.ts` |

Use single quotes and trailing commas. Prettier settings apply to editors with Prettier available. Keep render free of side effects. Unsubscribe on cleanup and handle failed promises. Explain unavoidable exceptions at the narrowest boundary. Strict types, no explicit any and no non-null assertions apply even during migrations.

Virtualize long lists. Put surrounding content into list headers and footers and keep item keys stable. Avoid nested same-axis scroll containers. Load large optional data on demand. Profile before adding memoization. Do not assume React Compiler is enabled.

## Privacy review

Check the complete path from an untrusted response to display, persistence, analytics, errors and background snapshots. Keep records, tokens and notification payloads out of reports. Review each new persisted field for sensitive data. Scrub Sentry events before sending. Validate initial URLs and redirects, restrict WebView origins, disable popups and escape dynamic HTML. Signed-in screens allow screenshots, screen sharing and unblurred app-switcher previews. Keep patient information out of shared captures. Test with synthetic records on physical devices. Keep Sentry performance tracing disabled until route names and span attributes have a reviewed redaction policy. [TLS pinning](security/ssl-pinning.md) is pending.

## Local checks and CI

| Command | What it verifies |
| --- | --- |
| `npm run check` | Lint, strict types, styles, source release checks, Jest and coverage |
| `npm run typecheck:ci` or `npm run typecheck:strict:ci` | Same strict zero-error compiler check |
| `npm run inline-style:ci` | Counts JSX style objects and direct array entries per TSX file. New files start at zero |
| `npm run test:ratchet` | Runs all tests and compares line coverage for each measured file with its saved value |
| `npm run bundle:ci` | Exports iOS with local dotenv disabled. Total Hermes bytecode limit is 7,000,000 bytes, based on 6,678,729 measured bytes |
| `npm run release:check` | Scans source for test payment artifacts, temporary URLs and retired SDKs |
| `npm run release:production` | Also requires production, live auth, HTTPS origins and removal of mock backend references |

Run from the repo root. After a successful coverage run use `npm run baseline:update` to record improvements and new files. Review both JSON diffs, including renamed files. Investigate regressions before accepting a changed baseline. The first coverage run for a new file sets no minimum until its baseline is recorded. New behavior still needs tests. Keep Jest able to exit naturally. Use infinite cache retention in isolated test clients to avoid scheduling eviction timers, and release subscriptions on unmount.

Pull requests and main branch pushes also run npm audit, Gitleaks, Semgrep and CodeQL. Check repository CodeQL availability and Actions permissions. Production readiness runs manually or on v-prefixed tags. Provide the four public repository variables named in the workflow. The local command reads exported environment variables directly. These checks do not publish, sign or deploy builds.

## Review cadence

For each change check affected callers, focused tests and the relevant platform flows. Smoke-test changed features on a real device before a major release. Review high-risk integrations when introduced. Revisit the whole app annually and after major framework or regulatory changes. Track unresolved findings in [REVIEW_STATUS.md](../REVIEW_STATUS.md).
