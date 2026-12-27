# Flipsy (React Native / Expo SDK 58)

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

## Where things are
```
src/app/                 screens (Expo Router)
src/components/splash/   opening animation: the icon's pages fan out (layers in assets/images/splash)
src/components/book/     year books and month pages
src/components/cleanup/  photo wheel cards, swipe deck, finished month
src/components/onboarding/
src/components/ui/       shared: buttons, icons, wheel, images
src/hooks/  src/lib/  src/theme/
assets/app.icon          iPhone icon (Icon Composer), assets/images: Android icon and splash
assets/app-icons         icons to choose in Settings (plugins/withAppIcons.js)
marketing/               store images, videos, screenshots (marketing/README.md)
website/                 landing page, plain HTML (website/README.md)
```

## Release it
Store builds, OTA updates and credentials: [docs/RELEASE.md](docs/RELEASE.md)

## What's wired
- Real library scan (paged Query.exeForMetadata), grouped year → month → day
- Onboarding (first launch only): permission → "Your Flipbook / free up X" → Try-it-now drag tutorial
- Home year arc with snap + haptics, Clean Up pill jumps to suggested month
- Month calendar-collage flipbook, CTA label follows visible month, day tap → cleanup
- Cleanup arc: sort (Date/Size/Suggested/Favorites), drag-right set-aside, undo,
  batch confirm → real delete (system sheet), month-cleaned stamp
- Hidden for now: create-video template previews (Original/Timeline/Calendar Journal/Big Shots/
  Film Collage × Vertical/Horizontal)
- Bin behind Face ID, fingerprint or passcode. Android 11+: the phone's own bin, with restore and delete.
  iPhone: a list of what Flipsy deleted; only Photos can restore it, Apple gives apps no way to do so
- Settings with a lock for the whole app (off at first), a choice of app icons, privacy policy screen, opening animation

## Known next steps (from trd.md §7)
- Sizes are estimates (SDK 58 MediaLibrary exposes no file size) — labelled in UI;
  resolve exact size per set-aside asset before release
- To do: finish Create Video (MP4 export, stretched style buttons, preview covering the title),
  then set `CREATE_VIDEO_ENABLED` in `src/lib/features.ts`
- SQLite index cache (scan is in-memory now)

## Third-party model
Sentence search uses CLIP ViT-B/32 from OpenAI, under the MIT License
([full text](docs/licenses/CLIP-LICENSE.txt)). It is not part of the app: people who want it download it from
[Software Mansion's ExecuTorch export](https://huggingface.co/software-mansion/clip-vit-base-patch32-ExecuTorch),
about 162 MB, and it runs on the phone through `react-native-executorch`. The app needs iOS 17 or Android 8.

`assets/models/sface.tflite` is SFace (`face_recognition_sface_2021dec.onnx`) from the
[OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface), used under the
Apache License 2.0 ([full text](docs/licenses/SFace-LICENSE.txt)). Changed: converted to TensorFlow Lite
with 16-bit weights. It runs on the phone and groups photos of the same person.
