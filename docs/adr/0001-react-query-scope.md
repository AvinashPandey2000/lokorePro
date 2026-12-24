# ADR 0001 — Server state belongs to TanStack Query

**Accepted for Loktore Doctor**

Doctor screens often share an appointment or patient record. Independent copies of a response and its loading flags can disagree after edits or sign-out.

Feature services normalize backend data behind typed return values. Hooks own query keys, freshness, cancellation and mutation invalidation through the shared client in `src/core/query/queryClient.ts`. Keep the same interface when replacing a mock transport. Use the existing retry policy and invalidate both lists and affected details after writes.

Use Redux Toolkit for shared client state such as preferences and session metadata. Keep transient inputs local. Persist only audited preferences. Never persist the query cache or clinical drafts. Keep credentials in SecureStore.

Review a new data flow by testing empty, loading, failure, success, mutation refresh and account changes. Verify the previous session's records cannot appear after switching accounts.
