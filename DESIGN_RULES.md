# Loktore Doctor — Application Design Rules

This file is the visual source of truth for every new screen, component, and UI change in this application. Read it before designing or implementing UI. Behavior and data rules are in `FUNCTIONALITY_RULES.md`.

## 0. Current project state

The design system does **not exist yet**: there is no theme file and no shared UI components. The first UI task must create the foundation described in section 2 (`src/theme/` and the shared components in section 3) before building screens on top of it. After that, every screen must use it. Once the brand values (colors, font, exact scales) are decided, record them in section 2 of this file.

## 1. Non-negotiable rules

- Match the existing visual language. Do not invent new colors, spacing values, corner styles, shadows, or text styles for a single screen.
- Use semantic tokens from the theme through a `useTheme()` hook. Never hard-code hex, RGB, or named colors in screens or components.
- Reuse shared components before creating new ones. If a shared component is almost right, extend it with a variant instead of copying its styles.
- Support both light and dark themes. A screen is incomplete if it only works in one.
- Respect safe areas and keyboard behavior on every screen (use `react-native-safe-area-context` through a shared screen container).
- Minimum interactive touch target is 44 x 44. A smaller visible icon must use padding or `hitSlop` to reach it.
- Use one icon family across the app (`@expo/vector-icons`, one set chosen on first use). Do not mix icon sets without a project-wide decision.
- Every screen must work on phones and tablets, in portrait and (where supported) landscape.
- Preserve previously working screens and states. A UI change must not regress layout, interactions, navigation, accessibility, responsiveness, or theme behavior.

## 2. Theme foundation

All values live in `src/theme/` and are read through `useTheme()`. If a value will be used more than once, it belongs in the theme or a shared component.

### Color roles

Define these semantic roles for both light and dark palettes. Screens use the role, never the raw value.

| Token | Use |
| --- | --- |
| `primary` / `primaryText` / `primarySoft` | Main CTA and active state / text on primary / subtle selected background |
| `background` | Main screen background |
| `surface` / `card` | Inputs, muted panels / cards and grouped rows |
| `border` / `borderSubtle` | Input and card outlines / dividers |
| `text` / `textMuted` / `textSubtle` | Primary / secondary / metadata and placeholder text |
| `success` / `successSurface` | Successful or available states |
| `info` / `infoSurface` | Informational messages |
| `warning` / `warningSurface` | Warnings |
| `danger` / `dangerSurface` / `dangerBorder` | Validation errors and destructive actions |
| `overlay` | Modal and sheet scrim |

Color usage:

- Primary is an accent, not a full-screen background.
- Use danger only for errors, destructive actions, or genuinely negative status.
- At most one prominent primary CTA per screen section.
- Contrast must meet WCAG AA (4.5:1 for body text) in both themes.

### Spacing scale (4-point grid)

| Token | Value | Use |
| --- | ---: | --- |
| `xs` | 4 | Tight icon/text spacing |
| `sm` | 8 | Label-to-field, compact internal spacing |
| `md` | 12 | Related items, row gaps |
| `lg` | 16 | Card padding, default component gap |
| `xl` | 24 | Screen padding, section spacing |
| `xxl` | 32 | Separation between major groups |

- Do not use values off the scale (7, 13, 19, 27…) unless it is an established component detail.
- Prefer `gap` for sibling spacing. Do not combine parent `gap` and child margins for the same separation.

### Radius scale

| Token | Use |
| --- | --- |
| `sm` | Small controls, compact tiles |
| `md` | Inputs, search fields, icon tiles |
| `lg` | Cards, grouped rows |
| `xl` | Sheets and large surfaces |
| `pill` (999) | Buttons, chips |

### Typography roles

Use a shared `ThemedText` component with variants. Do not set one-off font sizes when a role fits.

| Role | Typical use |
| --- | --- |
| `h1` | Onboarding / major empty-state title |
| `h2` | Screen title |
| `title` | Card, modal, and section titles |
| `bodyLg` | Emphasized supporting text |
| `body` | Default copy, list content, inputs |
| `label` | Form labels |
| `caption` | Timestamps, metadata, helper and inline error text |

- Use sentence case for headings, labels, and buttons. Reserve uppercase for small section labels.
- No font size below 11.
- Support system font scaling. Do not put text in fixed-height containers that clip larger text.

## 3. Shared components

Create these once and reuse them everywhere:

- `ScreenContainer` — safe areas, screen padding, background, keyboard avoidance, and maximum content width on tablets.
- `ThemedText` — typography roles and color tones.
- `Button` — primary, secondary, ghost, destructive; default and compact sizes; loading and disabled states.
- `TextField` — label, input, helper text, error text, focus/error/disabled states.
- `Card`, list row, empty state, error state, and banner components as they are first needed.

Do not create a second button, text, card, input, header, or list-row implementation when a shared one exists.

## 4. Responsive layout

- Use Flexbox and `useWindowDimensions()`; do not read `Dimensions` once at module load.
- Avoid fixed widths and heights for content; use `flex`, percentages, `minHeight`, and `maxWidth`.
- On tablets, constrain reading and form content to a comfortable maximum width (around 560–640) and center it, or switch to a multi-column layout where it improves the screen. Do not stretch forms and buttons edge to edge on a tablet.
- Use `numberOfLines` only where truncation is acceptable and the full meaning is available elsewhere.
- Check every screen on a narrow phone, a large phone, and a tablet before calling it complete.

## 5. Buttons and inputs

- Button height: minimum 48 (default) and 44 (compact). Radius `pill`. Label uses `body` size, semibold.
- Disabled/loading: reduced opacity, repeated presses blocked, spinner inside the button for loading; button width must not jump.
- Pressed: opacity around 0.85 feedback.
- Icon buttons: 44 x 44 pressable area, `accessibilityRole="button"`, and a meaningful `accessibilityLabel`.
- Text input height: minimum 48. Label above, 8 spacing. Focus uses `primary` border; error uses `danger` border plus a message below.
- Always set `keyboardType`, `autoCapitalize`, `autoCorrect`, `textContentType`/`autoComplete`, and `secureTextEntry` where relevant.
- Forms must stay usable with the keyboard open.

## 6. Error presentation

Choose the presentation by where the user can resolve the error:

| Error type | Presentation |
| --- | --- |
| Invalid field | Inline below that field |
| Form/API submission | Form-level banner plus field errors when available |
| Screen/data load failure | Full-content error state with a Retry action |
| Temporary background failure | Toast; keep existing data visible |
| Destructive or high-impact failure | Persistent banner or dialog |
| Auth/session expiry | Session-expired message, then sign-in flow |

- Say what happened in plain language and what to do next. Never show raw status codes, stack traces, endpoint names, or backend wording.
- Keep the user's entered values after a failed submission.
- Do not rely on red alone; include text and, where useful, an icon.
- Do not show a toast and an inline error for the same failure.

## 7. Dialogs, banners, and toasts

- Use a dialog only when the user must decide before continuing. Keep it to two actions: safe action first, confirming action last. Destructive actions use `danger`.
- Action labels describe the action (`Cancel appointment`, `Sign out`, `Discard changes`), not `Yes`/`No`.
- Do not confirm harmless or easily reversible actions.
- Banners are for persistent screen-level states (offline, action required); place them below the header.
- Toasts are for brief, non-blocking results only; about 3 seconds; never cover the primary action or keyboard; queue rather than stack.

## 8. Loading states

| Situation | Treatment |
| --- | --- |
| Initial screen/list load | Skeleton matching the final layout |
| Short isolated action / form submit | Spinner inside the triggering button |
| Pull to refresh | Native `RefreshControl`; keep content visible |
| Background refetch | Keep cached content visible |
| Next page | Footer spinner; keep loaded items |
| Upload/download | Progress bar with percentage or status |
| App start / auth restore | Splash screen (`expo-splash-screen`) |

- Never replace usable cached content with a full-screen spinner.
- Never add artificial delay to make a loader visible.
- Skeletons use `surface` and must work in both themes.

## 9. Empty, success, offline, and permission states

- Distinguish "no data yet", "no search results", and "content unavailable". Use an icon, a short title, one supporting sentence, and at most one action.
- Do not show an empty state while the first load is still running.
- Success must be shown with text/icon, not color alone. Avoid confirmation dialogs after routine success.
- Offline: keep cached data visible, show one offline banner, and disable only the actions that need a connection.
- Permissions: explain the benefit before the system prompt; if denied, explain what is unavailable; if blocked, offer `Open settings`. Do not re-trigger the system prompt after denial.

## 10. Accessibility

- Add `accessibilityRole`, `accessibilityLabel`, `accessibilityHint`, and `accessibilityState` where the element does not provide them automatically.
- Announce errors and long-running loading states to screen readers.
- Keep a logical focus order; move focus to the first invalid field when practical.
- Do not communicate meaning through color alone.

## 11. Patient data on screen

- Do not show patient or medical details in notification previews, toasts, or error messages.
- Mask sensitive identifiers where full values are not needed.
- Consider screen-recording and app-switcher exposure for screens showing medical records.

## 12. Do not do this

- Do not hard-code colors, font sizes, or spacing in screens.
- Do not add a "close enough" new color, radius, or shadow.
- Do not create duplicate UI components.
- Do not use touch targets smaller than 44 x 44.
- Do not design only the happy path or only the light theme.
- Do not build layouts that only work at one phone width.
- Do not block the screen with a full-screen loader during background refetch.

## 13. UI completion checklist

- Theme tokens and shared components were reused.
- Typography uses a defined role; colors come from the theme and work in dark mode.
- Spacing and radii follow the scales.
- Touch targets, buttons, and inputs use the standard sizes.
- Loading, empty, error, disabled, pressed, and focused states are handled where relevant.
- Layout checked on narrow phone, large phone, and tablet; safe areas, keyboard, and font scaling considered.
- Accessibility properties are set.
- Existing screens and shared-component consumers were checked for regressions.
