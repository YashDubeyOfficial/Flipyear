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
Any static host works. With Cloudflare Pages, Netlify or Vercel, set the folder to `website` and leave the build command empty.

## When the app is in the stores
- Replace both "Coming soon to iPhone and Android" lines in `index.html` with the store badges and links.
- Change `og:image` to a full web address (`https://your-domain/img/share.png`), or link previews show no picture.
