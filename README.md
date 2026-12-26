# Flipbook Cleaner (React Native / Expo SDK 58)

Original app built from `../docs/spec.md`, `../docs/trd.md`, `../docs/systemdesign.md` —
the exact flow from the reference screen recordings: onboarding hook → drag-right
tutorial → home year arc → month flipbook → cleanup arc → recap templates.
100% on-device, real photo access via expo-media-library.

## Run it (dev build required — MMKV/Skia/Reanimated native code)
```bash
npm install
npx expo run:ios        # or: npx expo run:android
# physical device without a Mac: eas build --profile development --platform ios
npm start               # then open the dev build
```
Expo Go will not work for the full app (native modules).

## Release it
Store builds, OTA updates and credentials: [docs/RELEASE.md](docs/RELEASE.md)

## What's wired
- Real library scan (paged Query.exeForMetadata), grouped year → month → day
- Onboarding: permission → "Your Flipbook / free up X" → Try-it-now drag tutorial
- Home year arc with snap + haptics, Clean Up pill jumps to suggested month
- Month calendar-collage flipbook, CTA label follows visible month, day tap → cleanup
- Cleanup arc: sort (Date/Size/Suggested/Favorites), drag-right set-aside, undo,
  batch confirm → real delete (system sheet), month-cleaned stamp
- Create-video template previews (Original/Timeline/Calendar Journal/Big Shots/
  Film Collage × Vertical/Horizontal)
- Settings + paywall shell

## Known next steps (from trd.md §7)
- Sizes are estimates (SDK 58 MediaLibrary exposes no file size) — labelled in UI;
  resolve exact size per set-aside asset before release
- MP4 export encoder spike; RevenueCat wiring; SQLite index cache (scan is in-memory now)
