# Loktore Pro

Doctor-facing mobile app built with Expo SDK 57, React Native 0.86, React 19 and Expo Router. The patient and pharmacy clients live in a separate repository.

## Local setup

Use Node 22.22.3 (the CI version), npm and an iOS simulator or Android emulator. Native builds need Xcode and CocoaPods on macOS or Android SDK tools and JDK 17.

1. Run `npm ci` from the repository root.
2. If there is no local `.env`, copy `.env.example` to `.env`. Set the API and image origins. Use synthetic data for development. Everything prefixed with `EXPO_PUBLIC_` ships to devices.
3. Run `npm run ios` or `npm run android`. Use `npm run emulator` to pick an Android target. For an already installed debug app, start Metro with `npm start`.
4. Verify the welcome screen on a fresh install or the appropriate session redirect on relaunch. Test in English and French.

The iOS 27 launch path uses scene support in expo-build-properties. Keep the generated delegate and scene manifest in sync. Review native diffs after prebuild and avoid clean regeneration over local work.

**Development status** — mock auth is the fallback. Live sign-in alone does not switch scheduling and patient services to live data. See [open work](REVIEW_STATUS.md) before preparing a release.

## Development

Start with [AGENTS.md](AGENTS.md), [development](DEVELOPMENT_RULES.md), [design](DESIGN_RULES.md) and [functionality](FUNCTIONALITY_RULES.md). The [engineering handbook](docs/engineering-handbook.md) maps common tasks to files and lists local and CI checks. Run `npm run check` before review.
