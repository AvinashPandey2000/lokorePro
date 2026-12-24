# Loktore Doctor review status

This tracker records evidence from work on the doctor app. It is not a full release audit. Keep IDs stable, add the newest entries first and link fixes to verification. Use Open, Deferred, Accepted or Resolved.

| ID | Status | Scope | Evidence and next check |
| --- | --- | --- | --- |
| D-10 | Resolved | Account isolation | Reinstall checks fail closed. SecureStore operations run in order. Logout invalidates failed deletions, clears toasts and resets provider availability. See secureStorage and sessionService tests. |
| D-09 | Resolved | External navigation | Legal content and redirects require HTTPS on loktore.com or a subdomain. Unsupported links are refused inside the WebView. Service origins must be HTTPS. See urlSafety and env tests. |
| D-08 | Resolved | Diagnostic data | Drop request details, mask sensitive fields and URLs, and discard events on scrub failure. Performance tracing is disabled pending a reviewed span policy. See logging tests. |
| D-07 | Resolved | Notification routing | Only own entries of the route table are accepted. The bridge clears consumed responses and deduplicates cold-start taps. See NotificationsBridge and notificationTarget tests. |
| D-06 | Resolved | Inactivity | App resume preserves time already spent idle. See useIdleLogout tests. |
| D-05 | Resolved | Network listeners | Query lifecycle teardown releases NetInfo. An old cleanup cannot remove a new subscription. See queryClient tests. |
| D-04 | Resolved | Test cleanup | Test clients avoid real cache eviction timers. Jest completed 48 suites without forceExit. |
| D-03 | Open | Production data | `npm run release:production` flags feature imports of the in-memory backend. Replace mock service implementations, validate contracts and rerun with production settings. |
| D-02 | Open | Native privacy | Signed-in routes now use expo-screen-capture with an iOS app switcher overlay. Verify screen recording, screenshots and recent-app previews on physical devices with synthetic records. Pinning is pending. See [TLS notes](docs/security/ssl-pinning.md). |
| D-01 | Resolved | iOS 27 launch | Expo SDK 57 scene support enabled. The iPhone 17 simulator rendered the welcome screen. Regression check in `__tests__/iosStartup.test.ts`. |
