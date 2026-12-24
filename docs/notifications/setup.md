# Doctor app notifications

The app uses expo-notifications and expo-task-manager. Native identity is `com.loktore.doctor.app` on both platforms. Check the Android Firebase client in the configured google-services file and the iOS push entitlement, provisioning profile and APNs credentials for that identity. Keep signing keys outside the repository. Rebuild after changing native configuration.

The signed-in `NotificationsBridge` creates the Android default channel and registers background work. Settings owns the permission prompt. Once permission is granted the bridge obtains a native device token and calls `registerPushToken`. Confirm server registration in staging. The background task is currently a placeholder.

Use a generic localized preview with no patient, diagnosis or appointment details. Send a known target in the data field, for example `{"target":"Notifications"}`. Check `src/core/notifications/notificationTarget.ts` for supported targets. Treat IDs as untrusted and verify access on the server. Never execute a server-provided route or log tokens and payloads.

On physical Android and iOS devices test permission denied, allowed and revoked, foreground delivery, background tap, cold start and duplicate delivery. Confirm an unknown target is ignored, a valid tap opens once and sign-out prevents access. Check both languages and verify that lock-screen previews are generic. Record device, build and outcome without payloads.
