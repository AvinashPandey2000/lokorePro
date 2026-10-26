# Loktore Doctor — Functionality and Architecture Rules

This file is the engineering source of truth for application behavior, function logic, API integration, server state, global state, validation, security, and tests. Read it before implementing or changing functionality.

Visual styling and user-facing presentation are governed by `DESIGN_RULES.md`. A feature that changes both behavior and UI must follow both files. The general workflow (plan, research, library selection, testing, completion) is in `DEVELOPMENT_RULES.md`.

## 0. Current project state

The shared infrastructure exists — reuse it, never add a second one:

| Responsibility | Where |
| --- | --- |
| API client, interceptors (auth header, AES response decoding, single-flight 401 sign-out), `AppError` normaliser, endpoints | `src/core/api/` (`client.ts`, `appError.ts`, `crypto.ts`, `endpoints.ts`, `session.ts`, `csrf.ts`, `errorMessage.ts`) |
| Mock transport for services whose backend is not routed yet | `src/core/api/mockTransport.ts` + `src/data/mock/backend.ts` |
| QueryClient (+ AppState focus and NetInfo online wiring) | `src/core/query/queryClient.ts` |
| Redux store (`session`, `preferences`, `availability`; only `preferences` persisted) | `src/core/store/` |
| Secure token storage (`expo-secure-store`, fresh-install reset) | `src/core/storage/secureStorage.ts` |
| Central sign-in / sign-out / restore, 401 wiring, idle logout | `src/features/session/` |
| Env config (`EXPO_PUBLIC_*`) | `src/core/config/env.ts` |
| Logging, Sentry (scrubbed) | `src/core/logging/` |
| i18n (fr primary, en fallback) | `src/core/i18n/` |
| Push notifications (`expo-notifications`) and target → route mapping | `src/core/notifications/` |
| Toast queue | `src/core/feedback/toast.ts` + `src/components/ToastHost.tsx` |
| Routes (Expo Router, guards in the root layout) | `src/app/` |
| Features (service + query keys + hooks + model) | `src/features/<feature>/` |

Feature services for appointments, patients, schedule, prescriptions, invitations, centers, earnings, settings, notifications and the provider profile currently resolve against the in-memory mock backend (no gateway pod yet). Auth uses the real identity endpoints when `EXPO_PUBLIC_AUTH_MODE=live`; the default `mock` keeps the UI-only flow. Replacing a mock service body with a `getJson`/`postJson` call must not require any screen change.

## 1. Non-negotiable rules

- Inspect the existing implementation before adding a new pattern. Extend the current project flow unless there is a documented reason to replace it.
- Use TypeScript with explicit domain types. Do not use `any` to bypass unclear data.
- Keep presentation, business logic, server communication, and global state responsibilities separate.
- Screens and visual components must not call APIs directly.
- Use `@tanstack/react-query` for all remote/server state and its request lifecycle.
- Use `@reduxjs/toolkit` with `react-redux` for shared client-owned state.
- Never duplicate TanStack Query data, loading state, or API errors in Redux.
- Keep local UI state local unless another part of the app genuinely needs to own it.
- Do not silently catch errors. Handle, normalize, report, or intentionally rethrow them.
- Never expose or log secrets, credentials, authorization headers, or patient/medical/personal data.
- Read the exact Expo SDK documentation for the installed `expo` major version before using or changing an Expo API.
- Preserve all previously working behavior. A task is incomplete if it breaks or degrades an existing feature, flow, screen, platform, or integration.

## 2. Source of truth and decision priority

When implementation rules conflict, use this order:

1. Existing working project architecture and shared infrastructure
2. This file
3. Official Expo, TanStack Query, Redux Toolkit, and React Native documentation
4. A feature-specific exception with a code comment explaining why it is necessary

If functionality will be used by more than one screen, put it in a shared feature hook, service, utility, or state layer instead of copying it.

## 3. Required responsibility flow

```text
Screen / component
  -> event handler or feature hook
  -> TanStack query/mutation hook or Redux action
  -> domain/service function
  -> shared API/native client
  -> external system
```

Responsibilities:

- Screen/component: render state, collect input, and trigger meaningful actions.
- Feature hook: compose reusable behavior and translate infrastructure state for the UI.
- Query/mutation hook: own server-state lifecycle, cache behavior, and invalidation.
- Redux slice: own shared client state transitions only.
- Service/domain function: implement business operations and map request/response models.
- Shared client: base URL, headers, authentication, timeout, serialization, normalized failures, and transport concerns.
- Utility: small deterministic transformation with no UI or infrastructure knowledge.

Do not skip layers merely to save a small amount of code when doing so couples a screen to infrastructure.

## 4. Project and feature organization

Follow the project's established folder layout. When new functionality needs structure, prefer feature ownership:

```text
src/features/<feature>/
  api/                 # service functions, DTOs, query keys
  hooks/               # feature query/mutation/composition hooks
  state/               # Redux slice/selectors only when needed
  types.ts             # feature domain types
  validation.ts        # reusable validation logic
  __tests__/           # behavior tests
```

- Keep app-wide infrastructure such as the API client, query client, Redux store, secure storage, and logging in shared core modules (for example `src/core/`).
- Keep route files only in `src/app/` once Expo Router is added; components, hooks, and utilities live outside it.
- Avoid generic dumping-ground files such as `helpers.ts`, `common.ts`, or a single enormous `utils.ts`.
- Keep files focused. Split by responsibility when a file begins coordinating unrelated behavior.
- Do not create duplicate clients, stores, providers, authentication handlers, or query-key systems.

## 5. Function and business-logic rules

### Function design

- Each function should perform one clear operation and have a name that describes its result or action.
- Prefer verbs for commands (`submitLogin`, `bookAppointment`) and nouns/predicates for derived values (`formatPatientName`, `isAppointmentUpcoming`).
- Prefer two or fewer positional parameters. Use a typed options object when values are related, optional, or easy to confuse.
- Return a consistent type on every path. Avoid mixed returns such as data, `false`, and `undefined` from the same operation.
- Use early returns for validation and guard conditions instead of deeply nested control flow.
- Keep pure transformations pure. Do not read global state, navigate, log, or call an API from a formatter/validator.
- Do not mutate input objects or arrays. Redux Toolkit reducer code may use Immer-style mutation syntax inside `createSlice`.
- Extract repeated domain rules into named functions. Do not extract trivial one-line logic merely to reduce line count.
- Add comments for the reason behind non-obvious business rules, not a narration of the syntax.

### Async functions

- Every promise must be awaited, returned, deliberately detached with documented handling, or collected for parallel execution.
- Use `Promise.all` only when operations are independent and all must succeed. Use an intentional alternative when partial failure is valid.
- Prevent duplicate submissions and race conditions for user-triggered async work.
- Support cancellation where the transport/library and user workflow make it useful.
- Do not add arbitrary delays, polling, or retry loops inside components.
- Put timeouts, retry policy, and polling intervals in the infrastructure/query layer and name non-obvious durations.
- Clean up subscriptions, timers, listeners, and native resources when their owner unmounts or changes.

### Side effects

- Keep reducers, selectors, validators, mappers, and query-key factories side-effect free.
- Perform navigation, analytics, notifications, persistence, and native actions at an explicit effect boundary.
- Do not navigate from a low-level API client or reducer.
- Avoid effects that merely copy one state value into another. Derive values during render or with selectors when possible.
- Every `useEffect` subscription must return cleanup when the subscribed API requires it.

## 6. TypeScript and data modeling

- Define domain types for business concepts and DTO types for API payloads when their shapes differ.
- Validate untrusted runtime data at the system boundary when incorrect shape can cause unsafe behavior.
- Use unions for finite states such as appointment status, request mode, or permission status.
- Model impossible states out when practical. Prefer a discriminated union over many booleans that can contradict each other.
- Do not use non-null assertions unless the invariant is enforced immediately before access.
- Use `unknown` for caught/untrusted errors and narrow it through the shared error normalizer.
- Keep identifiers typed consistently across API, query keys, Redux, navigation parameters, and UI.
- Do not send view-only properties back to the API.

Example state model for client-owned workflows (not for anything TanStack Query already owns):

```ts
type OperationState<T> =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: AppError };
```

## 7. API client and service rules

### Required API flow

```text
Component -> feature query/mutation hook -> service function -> shared API client
```

- First inspect how the project currently performs API calls and follow that client/service flow.
- Keep base URL, default headers, auth attachment, request serialization, response parsing, timeout, and normalized transport errors in one shared API client.
- Never call `fetch`, Axios, or another transport directly from a screen/component.
- Service functions describe domain operations such as `getAppointments` or `updateProfile`; they must not update UI state or navigate.
- Service functions return parsed typed data or throw a normalized `AppError`.
- Keep endpoint paths and transport details out of UI files and Redux slices.
- Centralize environment-specific base URLs and configuration. Never commit secrets; remember every `EXPO_PUBLIC_*` variable is bundled into the app and is public.
- Encode path/query parameters safely and omit undefined optional parameters.
- Follow the backend contract for dates, time zones, phone numbers, pagination cursors, and nullable fields.
- Use idempotency keys or backend-supported protection for retry-sensitive create/payment/booking operations when available.

### Authentication

- Use one centralized token attachment and refresh/session-expiry flow.
- Do not implement refresh logic independently in queries or screens.
- Allow only one refresh operation at a time; queue or retry eligible requests after it succeeds.
- On unrecoverable session expiry, clear sensitive cached/user state and route through the central sign-out flow.
- Store tokens and secrets only in `expo-secure-store`, never in AsyncStorage, Redux persisted state, or logs.
- Clear user-specific server and client state when signing out or switching account.

### Error normalization

Normalize transport/library failures into one typed application shape:

```ts
interface AppError {
  kind: 'network' | 'timeout' | 'validation' | 'unauthorized' | 'forbidden' | 'notFound' | 'rateLimited' | 'server' | 'unknown';
  message: string;
  status?: number;
  code?: string;
  fieldErrors?: Record<string, string>;
  retryAfterMs?: number;
}
```

- Preserve technical cause for safe diagnostics without exposing it directly to users.
- Map backend field validation to `fieldErrors`.
- Do not treat cancellation as a user-facing failure.
- Do not branch throughout the UI on transport-library-specific error shapes.

## 8. TanStack Query server-state rules

TanStack Query is the sole owner of remote data, request state, caching, synchronization, invalidation, retries, and pagination.

### Setup

- Create one `QueryClient` and provide it at the application root.
- Put shared defaults in the query client, but override freshness/retry behavior for feature needs.
- Connect `onlineManager` to the selected Expo/React Native network source.
- Connect `focusManager` to React Native `AppState` so stale data can refresh when the app becomes active.
- Do not persist patient/medical query data to disk. Persist only explicitly approved, non-sensitive data with versioning, expiry, and account isolation.

### Query keys and query functions

- Use feature-level query-key factories with stable serializable keys.
- Include every filter, identifier, account, sort option, search term, and page-affecting value in the key.
- Never reuse the same key for different response shapes.
- Query functions must use service functions and must not dispatch Redux actions or navigate.
- Use `enabled` for dependent/conditional requests rather than allowing an invalid request to run.
- Choose `staleTime` from the business freshness requirement. Do not blindly apply one value to every query.
- Use `select` or a service mapper for reusable transformations without mutating cached data.

### Reads, search, and pagination

- Use `useQuery` for reads and `useInfiniteQuery` for cursor/page-based lists.
- Distinguish initial pending from background fetching; retain usable cached data during refresh.
- Normalize and debounce server search input, normally 300-500 ms, and include it in the query key.
- Do not request the next page when a next-page request is already pending or no next page exists.
- Keep previous pages visible if fetching a later page fails and expose a retry for that page.
- Refetch on screen focus only when the feature freshness requirement justifies it.

### Mutations and cache updates

- Use `useMutation` for create, update, delete, send, book, cancel, and all other remote writes.
- Prevent repeated execution while the same user action is pending.
- On success, update exact cache entries or invalidate the narrowest affected query keys.
- Do not invalidate the complete cache for a local feature change.
- Use optimistic updates only when rollback is safe and useful: cancel affected queries, snapshot cache, apply the update, roll back on failure, then reconcile.
- Mutation functions must not show toasts or dialogs. Their caller/presentation layer chooses feedback using `DESIGN_RULES.md`.

### Retry policy

- Never retry validation, unauthorized, forbidden, not-found, or other deterministic client failures.
- Retry transient network/server reads with a small bounded count and backoff.
- Do not automatically retry mutations unless the operation is idempotent and duplicate execution is safe.
- Respect `Retry-After` and prevent retry storms when connectivity returns.
- Clear user-specific queries on sign-out or account switch.

## 9. Redux Toolkit client-state rules

Use Redux Toolkit only for shared client-owned state: session metadata, global preferences, feature flags, drafts that must survive navigation, and intentional app-wide coordination.

### Store and slices

- Create one store with `configureStore` and provide it once at the application root.
- Organize state by feature with `createSlice`, not separate action/reducer folders.
- Export typed `RootState`, `AppDispatch`, and typed app selector/dispatch hooks.
- Reducers must be deterministic and side-effect free.
- Keep state serializable and minimal. Store identifiers instead of duplicate nested objects where practical.
- Use intent-based action names such as `languageChanged` or `sessionExpired`.
- Read minimal state through selectors; use memoized selectors for expensive derived values.
- Reset identity-specific slices on sign-out and account switch.

### Do not store in Redux

- API response data, API loading/error state, or query pagination state.
- Navigation state owned by Expo Router.
- Local input values, expanded rows, or modal visibility used by only one screen.
- Values that can be derived cheaply from existing state.
- Promises, functions, React elements, class instances, errors, native objects, or subscriptions.
- Credentials, tokens, or patient data in persisted state.

### Persistence

- Persist only explicitly selected state that must survive restart.
- Add persistence schema versioning and migrations before persisted shapes evolve.
- Never persist transient loaders, errors, open dialogs, or native-resource objects.
- Use `expo-secure-store` for sensitive values and AsyncStorage only for non-sensitive data.

## 10. State ownership decision table

| State/data | Owner |
| --- | --- |
| API data (patients, appointments, profiles, reports) | TanStack Query |
| API pending/error/refetch/pagination state | TanStack Query |
| Create/update/delete/send API operation | TanStack Query mutation |
| Auth/session metadata | Redux Toolkit; tokens in `expo-secure-store` |
| Server-originated real-time entity update | Update/invalidate TanStack Query cache |
| Theme, language, or global preference | Theme flow or Redux Toolkit |
| One-screen field/input/filter value | Local component state |
| State shared by a small component subtree | Lifted state or scoped context |
| URL/route parameters and navigation history | Expo Router |

Before adding global state, ask: who owns it, who changes it, how long must it live, and can it be derived?

## 11. Forms and validation logic

- Keep simple field state local unless a multi-screen draft genuinely needs shared ownership.
- Validate required shape and format locally before submission, then apply server validation returned by the API.
- Keep reusable domain validation in pure functions or a shared feature schema.
- Normalize input consistently: trim appropriate text, normalize email casing where allowed, and use one shared phone-number rule.
- Do not mutate or discard user input after a failed request.
- Prevent duplicate submission while a mutation is pending.
- Treat server validation as authoritative and map field errors to the correct field names.
- Do not put form libraries' internal objects or callbacks in Redux.
- Navigation away from meaningful unsaved changes must follow an intentional discard/preserve rule.

## 12. Navigation and route logic

- Use Expo Router as the only navigation owner.
- Keep route paths and parameters typed.
- Validate external/deep-link parameters and fetched target existence before using them.
- Use `replace` for completed auth/onboarding steps when the user must not return to the previous screen.
- Prevent duplicate navigation from repeated presses or repeated effects.
- Do not navigate from reducers, selectors, API clients, or low-level utilities.
- Route guards must derive from the central auth/onboarding state and avoid redirect loops.
- Back behavior must preserve or intentionally discard in-progress state according to the feature requirement.

## 13. App lifecycle, notifications, and native resources

- Keep socket, notification, and native subscription ownership in a dedicated service/provider, not individual screens.
- Model multi-step workflows (booking, consultation, payment) as explicit finite states and valid transitions.
- Register a listener once at the correct lifecycle boundary and always remove it during cleanup.
- Handle foreground, background, interruption, connectivity loss, reconnection, and permission changes explicitly.
- Make repeated connect/disconnect/start/stop calls idempotent where practical.
- Validate notification/deep-link authentication, permission, and target availability before navigation.

## 14. Error handling, logging, and observability

- Catch errors at the boundary that can add context, recover, or translate them. Do not add empty catch blocks.
- UI-facing errors must come from normalized application errors and follow `DESIGN_RULES.md`.
- Log unexpected failures with safe context such as feature, operation, safe identifier, and request ID when available.
- Redact tokens, credentials, names, phone numbers, email addresses, and all medical/health information.
- Use development logging only behind a `__DEV__` guard; do not leave `console.log` calls in production paths.
- Expected validation/offline states should not be reported as unexpected crashes.
- Add an error boundary for recoverable rendering failures at an appropriate app/feature boundary.
- Analytics events must use stable names, avoid sensitive properties, and be triggered once per actual event.

## 15. Security and patient privacy

This app may handle patient and medical data. Treat all of it as sensitive.

- Treat all client input, route parameters, storage, deep links, and API responses as untrusted at their boundary.
- Never embed private server secrets in the app bundle, including `EXPO_PUBLIC_*` variables.
- Store credentials only through `expo-secure-store` and remove them on sign-out.
- Do not store patient/medical data on the device unless the feature explicitly requires it and the approach is approved.
- Do not expose patient or medical data in logs, alerts, notification previews, analytics, crash reports, or error messages.
- Apply least privilege to camera, photos, location, notifications, and other device permissions; request them only when the feature needs them.
- Use backend authorization as the source of truth; hiding a button is not authorization.
- Validate file type/size and sanitize filenames before upload (prescriptions, reports, images).
- Use HTTPS only. Do not weaken TLS/certificate checks or add insecure transport exceptions without explicit approval.

## 16. Performance and reliability

- Measure before adding memoization. Use `useMemo`/`useCallback` when referential stability or expensive work actually matters.
- Keep expensive transforms out of repeated render paths; use selectors or query `select` when appropriate.
- Use virtualized lists (`FlatList`/`SectionList`) for large collections, with stable keys derived from entity IDs.
- Use `expo-image` for remote images when image-heavy screens are added.
- Avoid sequential network requests when independent work can safely run concurrently.
- Do not poll when lifecycle-aware refetch, real-time events, or a longer interval meets the requirement.
- Bound caches, retries, timers, queues, and stored history.
- Handle rapid presses, stale responses, screen unmount, account switching, and connectivity changes without corrupting state.

## 17. Testing and verification

Tests use `jest-expo` and `@testing-library/react-native`. Run `npm test`, `npm run typecheck`, and `npm run lint`.

Verification must be proportional to the change:

- Pure business logic: unit tests for normal, boundary, invalid, and error cases.
- Redux slice/selectors: reducer transition and selector tests.
- Service/API mapping: request construction, response mapping, and normalized-error tests with mocked transport.
- TanStack Query hooks: pending, success, empty, error, retry, cache update/invalidation, and pagination behavior.
- Screens/flows: interaction tests for input, submit prevention, success, failure, navigation, and accessibility semantics.
- Bug fix: add a regression test when the behavior can be tested reliably.

Additional rules:

- Tests must not call production APIs or depend on real time, random values, or external accounts.
- Tests must not use real patient data; use clearly fake fixtures.
- Mock at the system boundary, not every internal function.
- Verify both iOS and Android behavior when native lifecycle, permissions, keyboard, notifications, or platform APIs are involved.
- Do not change unrelated failing tests merely to make the current change pass; report pre-existing failures separately.

### Regression protection

- Before editing shared components, hooks, services, store setup, query defaults, navigation layouts, theme tokens, or native configuration, find their existing consumers with a repository search.
- Keep changes scoped to the requested behavior. Do not rewrite unrelated working code during a feature or bug-fix task.
- Preserve existing public props, function signatures, route contracts, query keys, persisted-state shapes, and API behavior unless the task explicitly requires a breaking change.
- When a shared contract must change, update every consumer in the same task and provide compatibility or migration handling where needed.
- For platform/native changes, verify both iOS and Android. For theme/shared UI changes, verify light and dark themes.
- For API/state changes, verify pending, success, empty, error, retry, offline, session-expiry, and account-switch behavior where applicable.
- If a pre-existing issue or failing check is discovered, do not hide or silently alter it. Keep it separate from the task and report it clearly.
- Never declare completion while a regression caused by the current change remains unresolved.

## 18. Do not do this

- Do not call APIs directly from screens/components.
- Do not store server data or TanStack Query lifecycle state in Redux.
- Do not create another API client, Redux store, QueryClient, or authentication refresh flow for an existing responsibility.
- Do not put business rules inside JSX, side effects inside reducers, or transport details inside UI handlers.
- Do not use `any`, non-null assertions, or type casts to hide an unmodeled state.
- Do not swallow errors or show raw API/stack-trace messages to users.
- Do not persist secrets, tokens, patient data, loaders, errors, native objects, or promises in Redux/AsyncStorage.
- Do not log patient or medical information anywhere.
- Do not retry non-idempotent mutations automatically.
- Do not leave timers, event listeners, or subscriptions without cleanup.
- Do not fix one flow by breaking, disabling, bypassing, or weakening another existing flow.

## 19. Functionality completion checklist

Before considering functionality complete, verify:

- Existing architecture and API flow were inspected and reused.
- Functions have clear responsibilities, typed inputs/outputs, and predictable failure behavior.
- Components contain presentation and event wiring, not transport or complex business logic.
- API calls go through feature hooks/services and the shared client.
- Server state is owned only by TanStack Query; shared client state by Redux Toolkit without duplicating query data.
- Local state was not promoted globally without a real ownership/lifetime need.
- Validation covers both local input and server field errors.
- Auth expiry, offline, retry, cancellation, duplicate submission, and account switching were considered.
- Subscriptions, timers, and native resources are cleaned up.
- Patient and sensitive data is protected in storage, logging, notifications, and analytics.
- Relevant unit, integration, and regression checks pass.
- Any associated UI follows `DESIGN_RULES.md`.
