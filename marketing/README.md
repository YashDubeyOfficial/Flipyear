# Marketing files

Everything for the App Store, the Play Store and promotion. Change these files here and only here.
Replace a file under the same name; don't keep second copies elsewhere.

| Folder | What it holds |
| --- | --- |
| `app-store/` | Images to upload to App Store Connect, one folder per device size |
| `play-store/` | Images to upload to Google Play, and the 1024 x 500 banner |
| `icons/` | Icons at store size. The app's own icons are in `assets/` |
| `videos/promo/` | Promo video, 36 seconds with music, for iPhone and Android, wide and vertical |
| `videos/clips/` | Short screen recordings: flip, swipe, theme change, year wheel |
| `videos/how-to-use/` | How-to video. It still shows the old name, icon and design, so don't publish it |
| `screenshots/` | Plain app screens without frames or text, one folder per device |
| `source/` | Code and music that made the store images and the promo video |
| `CREDITS.txt` | Where the sample photos and videos come from, and their licences |

## Before you change something

- `screenshots/android-latest/` has the newest design (bin, app lock, loading screen, tighter wall,
  larger similar photos). The other screenshots, the store images and the promo video were made
  before that.
- Use only the sample photos in pictures, never private ones. This repository is public.
- The people in the photos did not agree to recommend the app, so don't suggest that they do.
- Keep each file under 100 MB, or GitHub refuses it.

## Making the images and the video again

`source/` runs on Linux with Node, Playwright, Python with Pillow and ffmpeg. The scripts expect it
at `/root/w`. These files are left out and must be added first: the sample photos
(`site/photos`, `site/thumbs`), the app screens (`site/cap`, named in `site/captures.js`),
the icons (`site/icon`) and the fonts Inter and Roboto (`site`).

- `render.cjs` makes the store images from `site/slide.html`
- `feature.cjs` makes the Play Store banner from `site/feature.html`
- `go.sh` makes the four promo videos from `site/film.html`; `audio.py` makes the music
