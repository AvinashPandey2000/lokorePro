# Loktore Doctor — Application Design Rules

This file is the visual source of truth for every new screen, component, and UI change in this application. Read it before designing or implementing UI. Behavior and data rules are in `FUNCTIONALITY_RULES.md`.

## 0. Current project state

The design system exists and every screen uses it:

- Tokens and palettes: `src/theme/palettes.ts` (raw brand values per market — the only colour literals in the app) and `src/theme/tokens.ts` (spacing, radius, typography, controls, shadows). Read them through `useTheme()`; build styles with `makeStyles((theme) => ({ … }))` from `@/theme`.
- Shared components: `src/components/` — `ScreenContainer`, `ThemedText`, `Button`, `TextField`, `Card`, `ListRow`, `SectionHeader`, `Avatar`, `Badge`, `Chip`, `SubTabs`, `Segmented`, `StatCard`, `MiniBars`, `ProgressBar`, `IconTile`, `IconButton`, `Icon`, `EmptyState`, `ErrorState`, `Banner`, `ToastHost`, `Skeleton`, `QueryState`, `Sheet`, `DateField`, `TimeField`, `PickerField`, `Select`/`MultiSelect`, `DialPicker`, `OtpInput`, `Checkbox`, `TextLink`, `FluidGrid`, `ImageCarousel`, `Accordion`, `BrandGradient`, `SiteChips`, `AuthScreen`, `AppHeader`, `ErrorBoundary`, `PressableScale`, `AnimatedIcon`, `GlassSurface`, `InfoRow`, `MetaText`, `Flag`, and the app shell in `src/components/shell/` (`AppShellScreen`, `LiquidTabBar`).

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

### Recorded values (Burkina Faso market)

Brand: Commissioner (9 weights, embedded with the `expo-font` config plugin). Icon family: **MaterialCommunityIcons** from `@expo/vector-icons`, always through `<Icon name=… />` so the glyph map in `src/components/Icon.tsx` stays the single place a glyph is chosen.

| Role | Light | Dark |
| --- | --- | --- |
| `primary` / `primaryText` / `primarySoft` | #107ACC / #FFFFFF / #EAF3FC | #5AAEEB / #00264C / #12314F |
| `primaryStrong` (pressed, brand text) | #00589E | #8CC7F2 |
| `background` | #F1F7FE | #0A1726 |
| `surface` / `surfaceMuted` / `card` | #FFFFFF / #E4EFFA / #FFFFFF | #172C45 / #1B3350 / #11233A |
| `border` / `borderSubtle` / `borderStrong` | #D5E3F0 / #E3EDF7 / #B9CCDD | #2A4461 / #1E3550 / #3A587A |
| `text` / `textBody` / `textMuted` / `textSubtle` | #0B2239 / #3C5468 / #4F6477 / #5C7183 | #EAF2FA / #C3D3E2 / #9DB2C5 / #8499AC |
| `success` / `successSurface` | #107ACC / #EAF3FC | #5AAEEB / #12314F |
| `info` / `infoSurface` / `infoBorder` | #107ACC / #EAF3FC / #B8D3EE | #5AAEEB / #12314F / #2E5A85 |
| `warning` / `warningSurface` / `accent` | #8A6300 / #FFF6DC / #F5B400 | #F5C542 / #3A2E0A / #F5B400 |
| `danger` / `dangerSurface` / `dangerBorder` | #B0211A / #FFF3F2 / #F0A9A3 | #FF8A80 / #3A1414 / #8C3A34 |
| `overlay` | rgba(11,34,57,0.45) | rgba(0,0,0,0.6) |
| `brandDeep` / `brandBright` (brand panels, gradient) | #00264C / #2E9BE0 | same |

Market decision carried over from the first app: **success and selected states stay in the blue brand family — no green appears in this market's UI.** Success is therefore always paired with a text label or a check icon, never colour alone. `textMuted`/`textSubtle` are one step darker than the first app's greys so secondary text meets WCAG AA on every light surface.

Spacing is exactly the 4-point scale below. Radius: `sm` 8 (segment items, small tiles), `md` 12 (inputs, icon tiles, banners), `lg` 20 (cards), `xl` 28 (sheets), `pill` 999 (buttons, chips, badges). Typography (size/line height): `h1` 26/32 Bold, `h2` 20/26 Bold, `title` 17/24 SemiBold, `bodyLg` 16/24 Medium, `body` 15/22 Regular, `label` 13/18 Medium, `caption` 12/17 Regular, `tab` 11/14 Medium (tab bar only). Icons: `iconSize` xs 14 / sm 16 / md 20 / lg 24 / xl 28. Avatars: `avatarSize` sm 32 / md 40 / lg 52 / xl 64. Controls: button 50 (compact 44), input 48, border 1.5, icon button 44. Shadows: `card`, `button`, `raised`, `floating` (per scheme, in `tokens.ts`). Tablet column 720 (app) / 468 (forms) / 480 (sheets), switching at 768 wide.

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

Font: **Commissioner** (already bundled, nine weights, full Latin Extended coverage for French — é è ê à ù ç œ). It is the brand face, so it is kept rather than replaced with Inter; do not add a second family.

Use a shared `ThemedText` component with variants. Do not set one-off font sizes when a role fits.

| Role | Size / line | Weight | Typical use |
| --- | --- | --- | --- |
| `h1` | 26 / 32 | Bold | Onboarding, auth and success titles |
| `h2` | 20 / 26 | Bold | Screen title in the app header, major section headings |
| `title` | 17 / 24 | SemiBold | Card, modal, section titles; patient/doctor names |
| `bodyLg` | 16 / 24 | Medium | Button labels, emphasised supporting text |
| `body` | 15 / 22 | Regular | Default copy, list content, input text |
| `label` | 13 / 18 | Medium | Form labels, chips, tabs (add `weight="semibold"` for controls) |
| `caption` | 12 / 17 | Regular | Timestamps, metadata, helper and inline error text |
| `tab` | 11 / 14 | Medium | Floating tab bar labels only |

- Use sentence case for headings, labels, and buttons. Reserve uppercase for small section labels.
- No font size below 11, and nothing carrying medical, appointment or fee information below 12.
- Body line height stays around 1.45× so long French strings never clip.
- `ThemedText` sets `includeFontPadding: false` so text centres with icons on Android; do not re-add vertical padding to compensate.
- Support system font scaling. Do not put text in fixed-height containers that clip larger text. Headers cap scaling with `maxFontSizeMultiplier` rather than truncating content.

### 2a. Motion

Motion tokens live in `theme.motion` (durations 150/220/320, stagger 45ms capped at 6 siblings, springs `press`/`settle`/`pop`). All animation runs on the UI thread with Reanimated and honours Reduce Motion.

| Situation | Use |
| --- | --- |
| Any tappable surface | `PressableScale` (Button, Card, Chip, IconButton already use it). Keep the 0.85 opacity cue as well. |
| Content appearing (skeleton → data, tab/filter change) | `Card` animates in by default; pass `reveal={index}` to stagger siblings, `reveal={false}` to opt out. Other views: `revealEntering(index)` / `fadeEntering()` from `components/reveal.ts`. |
| List reordering after filter/search | `layout={LinearTransition…}` on the row (see the appointments list). |
| Selection indicators | `Segmented` and `SubTabs` slide their selected surface; the tab bar bubble follows the finger. |
| Icon micro-interactions | `AnimatedIcon` — see §2c. |
| Success confirmation | The success tile springs in (`SuccessPanel`); toasts pop (success/info) or shake (warning/danger) their icon. |

Do not animate decoratively, loop anything except an in-progress `spin`, or exceed ~350ms for an entrance.

### 2b. Glass surfaces

`GlassSurface` is the only translucent surface. It is used for floating chrome that sits over scrolling content: the tab bar and toasts. Do not put forms or medical data on glass.

| Device | Rendering |
| --- | --- |
| iOS 26+ | Native Liquid Glass (`expo-glass-effect`), guarded by `isGlassEffectAPIAvailable()` |
| iOS < 26 | `expo-blur` system thin material + light frost |
| Android | Tonal near-opaque surface (Material convention; `expo-blur` would need a `BlurTargetView` around every screen) |
| Reduce Transparency on | Opaque card fill |

Glass clips to its radius (`overflow: 'hidden'`), so shadows go on a wrapper view.

### 2c. Icons, flags, and images

- One family: MaterialCommunityIcons through `Icon` (`src/components/Icon.tsx` is the only place a glyph is chosen).
- Add an icon where it speeds recognition: site/address → `mapPin`, phone → `phone`, email → `mail`, date → `calendar`, time → `clock`, fee → `cash`, practitioner → `doctor`, reason/specialty → `stethoscope`, insurance → `insurance`, file reference → `idCard`, centre → `medicalHome`. Do not add icons that only repeat obvious text.
- Status badges carry an icon (`Badge icon=…`) because success and info share the blue family in this market.
- Inline icon + fact: `MetaText` (icon centred on the first text line, so wrapping stays aligned). Labelled facts on detail screens/sheets: `InfoRow`.
- `AnimatedIcon` animations: `pop` (selection, check), `ring` (new notifications — plays only when the unread count goes up), `shake` (error), `bounce` (attention), `spin` (in-progress). They recreate UseAnimations-style motion on our own glyphs; do not import UseAnimations assets (web-only SVG, different stroke style).
- Language flags come from `LANGUAGE_META` (`src/core/i18n/languages.ts`) and render with `Flag`, always next to the language's own name. French uses 🇫🇷 — never Burkina Faso's flag for the language. Region-less `en` uses 🇬🇧 until a regional variant ships.
- Avatars use `avatarSize` tokens (lists `md`, card/detail headers `lg`, own identity `xl`). Photos (`uri`) are `cover`-cropped and clipped; initials show while loading and on error. Logos and illustrations use `contentFit="contain"`.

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
