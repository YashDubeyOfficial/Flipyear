# Flipsy website

A static page: plain HTML, CSS and JavaScript, with no build step and no libraries.

    cd website && python3 -m http.server 8000   # then open http://localhost:8000

| File | What it holds |
| --- | --- |
| `index.html` | the text and sections |
| `styles.css` | the look |
| `app.js` | scroll engine and one block per section |
| `kit.js` | the year wheel, calendar book and swipe stack, built from the app's measurements |
| `data.js` | which sample photos appear where |
| `video/` | web versions of the promo film (wide for desktop, vertical for phones); originals are in `marketing/` |
| `CREDITS.txt` | photo and font licences |

## Publish it
The page is made for GitHub Pages: https://yashdubeyofficial.github.io/Flipyear/
A push to `main` that changes this folder publishes it (`.github/workflows/website.yml`). Only this folder is published.

## When the app is in the stores
- Replace both "Coming soon to iPhone and Android" lines in `index.html` with the store badges and links.

## If the address changes
Change `og:url` and `og:image` in `index.html`, or link previews show no picture.
