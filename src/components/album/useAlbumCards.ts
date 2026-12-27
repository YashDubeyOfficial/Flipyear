import {
  AlphaType, ColorType, FilterMode, FontWeight, MipmapMode, Skia, TileMode, vec, type SkImage,
} from '@shopify/react-native-skia';
import { useCallback, useEffect, useRef } from 'react';
import { PixelRatio, Platform } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import type { Album } from '@/engine/albums';
import PhotoEngine from '@/modules/photo-engine';

export type Cards = Record<number, SkImage>;

/** Height of an album card for its width. */
export const CARD_SHAPE = 1.25;

const FONT = Platform.OS === 'ios' ? { fontFamilies: ['.AppleSystemUIFont'] } : {};
const WORKERS = 4;
/** Longest side read from a photo to show one face in it. */
const LONGEST = 2400;

async function read(id: string, w: number, h: number) {
  const pixels = await PhotoEngine!.pixelsAsync(id, w, h);
  return Skia.Image.MakeImage(
    { width: w, height: h, alphaType: AlphaType.Premul, colorType: ColorType.RGBA_8888 },
    Skia.Data.fromBytes(pixels), w * 4,
  );
}

/** The album's first photo and the part of it to show; for a person, the part around their face. */
async function coverOf(album: Album, w: number, h: number) {
  const { photos: [asset], spot } = album;
  if (!spot || !asset.width || !asset.height) {
    return { image: await read(asset.id, w, h), part: Skia.XYWHRect(0, 0, w, h) };
  }
  const long = Math.max(asset.width, asset.height);
  // The face takes up half the width of the card.
  const pw = Math.min((spot.size * long) / 0.5, asset.width, asset.height * (w / h));
  const zoom = Math.min(w / pw, LONGEST / long);
  const [iw, ih] = [Math.round(asset.width * zoom), Math.round(asset.height * zoom)];
  const [cw, ch] = [pw * zoom, pw * zoom * (h / w)];
  const place = (middle: number, size: number, all: number) => Math.max(0, Math.min(all - size, middle * all - size / 2));
  return { image: await read(asset.id, iw, ih), part: Skia.XYWHRect(place(spot.x, cw, iw), place(spot.y, ch, ih), cw, ch) };
}

/** The cover with the album's name and count written on it. */
function draw(album: Album, cover: Awaited<ReturnType<typeof coverOf>> | null, w: number, h: number, scale: number) {
  const surface = Skia.Surface.Make(w, h);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  const all = Skia.XYWHRect(0, 0, w, h);
  // Also stands in for a photo this phone cannot show, so the album can still be opened.
  canvas.drawColor(Skia.Color('#2C2C2E'));
  const paint = Skia.Paint();
  if (cover?.image) canvas.drawImageRectOptions(cover.image, cover.part, all, FilterMode.Linear, MipmapMode.None, paint);
  paint.setShader(Skia.Shader.MakeLinearGradient(
    vec(0, h * 0.4), vec(0, h), [Skia.Color('rgba(0,0,0,0)'), Skia.Color('rgba(0,0,0,0.62)'), Skia.Color('rgba(0,0,0,0.88)')], [0, 0.55, 1], TileMode.Clamp,
  ));
  canvas.drawRect(all, paint);
  const size = Math.max(18, Math.min(30, (w / scale) * 0.1)) * scale;
  const pad = size * 0.72;
  const shadows = [{ color: Skia.Color('rgba(0,0,0,0.7)'), blurRadius: 4 * scale, offset: { x: 0, y: scale } }];
  const write = (text: string, fontSize: number, color: string, weight: FontWeight, bottom: number) => {
    const words = Skia.ParagraphBuilder.Make({ maxLines: 1, ellipsis: '…' })
      .pushStyle({ color: Skia.Color(color), fontSize, ...FONT, fontStyle: { weight }, shadows })
      .addText(text).pop().build();
    words.layout(w - pad * 2);
    const top = bottom - words.getHeight();
    words.paint(canvas, pad, top);
    return top;
  };
  // The first fact is enough on a small card: "2026" of "2026 · 670 km from home".
  const top = write(album.subtitle.split(' · ')[0], size * 0.76, 'rgba(255,255,255,0.88)', FontWeight.Medium, h - pad * 0.8);
  write(album.title, size, '#FFFFFF', FontWeight.Bold, top - size * 0.06);
  surface.flush();
  return surface.makeImageSnapshot().makeNonTextureImage();
}

const looksOf = (a: Album, w: number) => [a.title, a.subtitle, a.photos[0].id, w].join('|');

/**
 * Album cards as pictures for the wall and the carousel, by place in `albums`. Only what is on
 * show is kept. While albums are still being sorted, a card stays up until its new version is drawn.
 */
export function useAlbumCards(albums: Album[], width: number, height: number) {
  const images = useSharedValue<Cards>({});
  const held = useRef<Record<number, { id: string; looks: string; image: SkImage }>>({});
  const wanted = useRef<number[]>([]);
  const busy = useRef(new Set<number>());
  const session = useRef(0);
  /** What the workers draw. A worker started before the newest render must not use its older album list. */
  const latest = useRef({ albums, w: 1, h: 1, scale: 1 });

  const scale = Math.min(2, PixelRatio.get());
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const publish = useCallback(() => {
    images.set(Object.fromEntries(Object.entries(held.current).map(([i, card]) => [i, card.image])));
  }, [images]);

  /** Draws these, nearest first, and lets go of all others. */
  const show = useCallback((indices: number[]) => {
    const now = session.current;
    wanted.current = indices;
    const work = async () => {
      for (;;) {
        if (now !== session.current) return;
        const { albums, w, h, scale } = latest.current;
        const i = wanted.current.find((n) => n < albums.length && held.current[n]?.looks !== looksOf(albums[n], w) && !busy.current.has(n));
        if (i === undefined) return;
        busy.current.add(i);
        // Offline or unreadable photos leave a plain card.
        const cover = await coverOf(albums[i], w, h).catch(() => null);
        if (now !== session.current) return;
        busy.current.delete(i);
        const image = draw(albums[i], cover, w, h, scale);
        if (!image) return;
        const keep = new Set([...wanted.current, i]);
        held.current = Object.fromEntries(Object.entries(held.current).filter(([key]) => keep.has(Number(key))));
        held.current[i] = { id: albums[i].id, looks: looksOf(albums[i], w), image };
        publish();
      }
    };
    for (let k = busy.current.size; k < WORKERS; k++) work();
  }, [publish]);

  // New results or a new size: cards move to their album's new place and are redrawn if they changed.
  useEffect(() => {
    const before = new Map(Object.values(held.current).map((card) => [card.id, card]));
    held.current = {};
    latest.current = { albums, w, h, scale };
    albums.forEach((a, i) => {
      const card = before.get(a.id);
      if (card) held.current[i] = card;
    });
    busy.current = new Set();
    publish();
    show(wanted.current);
    return () => { session.current += 1; };
  }, [albums, w, h, scale, show, publish]);

  return { images, show };
}
