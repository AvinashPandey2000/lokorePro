# Doctor app CMS layout guide

Use this guide for CMS sections, content-driven screens and briefs that reference Instamart. Keep the hierarchy of a clear main task, stable header, aligned actions and content-sized choices. Use [doctor design rules](../DESIGN_RULES.md) for colors, type, glass, motion and spacing.

## From payload to screen

1. Identify the title, description, action, repeated items, status and supporting metadata. Preserve stable IDs, clinical wording, units and ordering. Treat responses as unknown until validated in a service or mapper.
2. Map known block types to local components. Ignore unsupported optional blocks and collapse their spacing. A missing required clinical field needs a localized unavailable state. Never invent a value or silently turn an unknown status into success.
3. Resolve remote actions to known, authorized routes or validated web destinations. Keep session guards in Expo Router. Reject arbitrary styling, scripts, raw HTML and server-selected route names.
4. Render localized strings with `ThemedText` and [Commissioner roles](../src/theme/tokens.ts). Use `h1` for page title, `h2` for section or sheet heading, `title` for an item, `body` for instructions, `label` for controls and `caption` for optional metadata.

## Layout patterns

| Pattern | Doctor app implementation |
| --- | --- |
| Header and search | Use ScreenContainer, AppHeader and TextField. Keep the search footprint stable as suggestions change. Use a 48-point input and at least 44 points for actions. |
| Sections | Start at spacing.lg side insets and spacing.xl between groups. Pair SectionHeader with a localized action that wraps below long titles. |
| Grid | Use FluidGrid. Reserve image dimensions and collapse columns when labels collide. Keep selection visible and announced. |
| Detail and status | Use Card, ListRow and Badge. Align supporting text under its title. Pair status color with a word or accessible icon. |
| Choice sheet | Use Sheet with safe-area padding, aligned icon and text columns, growing rows, a visible selected state and keyboard-safe scrolling. Return focus to the trigger. |
| Long list | Use stable keys, header and footer slots. Test VERTICAL_LIST_PERF_PROPS on device for missing rows. Provide bottom padding for fixed controls. |

For a center listing, map the center name to the row title, address to optional body text and availability to a labeled badge. Omit the address gap when absent. Keep the schedule action reachable with larger French copy.

## Motion and validation

Use PressableScale and theme.motion. Animate opacity and transforms, preserve scroll position and reserve Skeleton space. Avoid replaying entry animations for recycled rows. Respect reduced motion, reduced transparency and screen reader focus. Supply QueryState loading, retry and empty states.

Check narrow and wide phones, tablet, keyboard, safe areas, English and French, larger text and both themes. On a release device, reverse scroll direction, change a filter, return from detail and open and dismiss a sheet. Record observed blank rows, jumps or missed taps separately from measured frame times.
