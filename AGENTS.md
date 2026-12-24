This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Project-wide implementation rules

1. Before any task — feature, bug fix, refactor, UI change, or new functionality — read and follow `DEVELOPMENT_RULES.md`.
   - Before creating or changing UI, also read and follow `DESIGN_RULES.md`.
   - Before creating or changing functionality, business logic, API calls, state, navigation, storage, subscriptions, or tests, also read and follow `FUNCTIONALITY_RULES.md`.
   - If a task changes both behavior and UI, follow both.
2. Follow the workflow: Understand → Search existing code → Research → Check Expo solution → Plan → Implement → Write tests → Run tests → Test functionality → Check responsive UI → Review → Complete.
3. Priority order: existing project patterns > Expo official solution > React Native solution > third-party library.
4. Every new functionality needs unit tests, and they must pass before the task is reported as complete.
5. Every screen/component must work on phones and tablets, in portrait and (where applicable) landscape, respecting safe areas.
6. Every change must preserve previously working functionality. Before finishing, check affected shared code and dependents for regressions.
7. Write all new code in TypeScript: `.tsx` for files with JSX, `.ts` otherwise — including tests. Do not add new `.js`/`.jsx` source files (config files such as `eslint.config.js` and `metro.config.js` are the exception). `strict` mode stays on; avoid `any`, `@ts-ignore`, and non-null assertions (`!`) — type props, API responses, and function returns explicitly.
8. Reuse the theme tokens and shared components. Do not introduce a new visual language for an individual screen.
9. API calls go through one shared API client and service layer — never create a second networking pattern. Use `@tanstack/react-query` for server state and `@reduxjs/toolkit` + `react-redux` for shared client state; never duplicate server data or its loading/error state in Redux.
10. This app may handle patient and medical data. Never log it, never put it in notification previews or analytics, and store tokens/credentials only in `expo-secure-store`. No secrets in the app bundle or `EXPO_PUBLIC_*` variables.
11. If a requested design or behavior conflicts with `DESIGN_RULES.md` or `FUNCTIONALITY_RULES.md`, keep the documented system consistent and point out the conflict, unless the user explicitly asks to change the system itself.
12. Do not commit, push, or create branches unless the user asks.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npm run lint                # lint (expo lint, eslint-config-expo)
npm run typecheck           # tsc --noEmit (strict mode)
npm test                    # unit + integration tests (jest-expo + @testing-library/react-native; feature tests in src/**/__tests__/, route-level flows in __tests__/ via src/test-utils/renderApp)
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck, and tests before declaring any task done.

After `npx expo install` of a dev-only package (test, lint, type tooling), check `package.json` — it may land in `dependencies`; move it to `devDependencies`.

## Navigation & Routing

- Entry is `expo-router/entry`. Route groups: `(intro)` and `(auth)` (signed out) and `(app)` (signed in: drawer → stack → tabs), guarded with `Stack.Protected` in `src/app/_layout.tsx`; `src/app/index.tsx` is the guard anchor that redirects each session state.
- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- `ios/` and `android/` are committed to this repo. Still configure native behavior through `app.json` and config plugins first; `npx expo prebuild --clean` regenerates these folders and wipes manual edits. Edit native files by hand only when no config option or plugin can do it, and state that clearly in the task summary.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Shared Loktore engineering practices

- Read [the engineering handbook](docs/engineering-handbook.md) for shared modules, quality checks and review scope. Follow the stricter doctor app rules where the sibling apps differ.
- For CMS content, remote sections or Instamart-style layouts, read [the mobile CMS guide](docs/mobile-cms-ui.md) and DESIGN_RULES.md. Use the doctor theme and preserve clinical meaning.
- For notification work read [the push guide](docs/notifications/setup.md). For data ownership see [ADR 0001](docs/adr/0001-react-query-scope.md).
- Keep render pure, hook dependencies complete and catch blocks meaningful. Use typed props, narrow unknown input and prefer @/ imports for shared modules. Update directly affected children and callers together.
- Run `npm run check` for lint, strict TypeScript, inline style limits, release markers, tests and per-file coverage. Run `npm run bundle:ci` for dependency, startup or bundle changes. Review baseline changes explicitly.
- For a requested staged audit use [review-pass](.claude/skills/review-pass/SKILL.md) and [the findings tracker](REVIEW_STATUS.md). Never transfer patient app findings, scores or production credentials.
