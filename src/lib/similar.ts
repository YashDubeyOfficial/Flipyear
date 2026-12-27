import { Image } from 'expo-image';
import { Asset } from 'expo-media-library';
import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { storage, type PhotoAsset } from './media';

export type PhotoGroup = { key: string; assets: PhotoAsset[] };

/** Shots further apart than this are never one moment, however alike they look. */
const WINDOW_MS = 3 * 60_000;
/** Without a fingerprint, only a rapid burst counts as similar. */
const BURST_MS = 3_000;
const MAX_GROUP = 9;
/**
 * How alike two shots must be. Tuned on re-framed copies of real photos and on
 * different photos: light may change between shots, but colour hardly does.
 */
const LIKENESS = 0.9;
const MAX_LIGHT_SHIFT = 0.16;
const MAX_HUE_SHIFT = 0.04;
const WORKERS = 3;
/** Longest wait for fingerprints before showing the month without the rest. */
const PATIENCE_MS = 6_000;

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';
const base83 = (s: string) => [...s].reduce((n, ch) => n * 83 + DIGITS.indexOf(ch), 0);

type Fingerprint = { tone: number[]; shape: number[]; energy: number };

/**
 * A blurhash is the picture's low-frequency cosine transform, which is what a
 * perceptual hash compares. Its average colour and its wave weights are read back here.
 */
function decode(hash: string): Fingerprint {
  const dc = base83(hash.slice(2, 6));
  const tone = [dc >> 16, (dc >> 8) & 255, dc & 255].map((v) => v / 255);
  const peak = (base83(hash[1]) + 1) / 166;
  const shape: number[] = [];
  for (let i = 6; i + 1 < hash.length; i += 2) {
    const v = base83(hash.slice(i, i + 2));
    for (const q of [Math.floor(v / 361), Math.floor(v / 19) % 19, v % 19]) {
      const n = (q - 9) / 9;
      shape.push(Math.sign(n) * n * n * peak);
    }
  }
  return { tone, shape, energy: Math.sqrt(shape.reduce((s, v) => s + v * v, 0)) };
}

function looksAlike(a: Fingerprint, b: Fingerprint) {
  const shift = a.tone.map((v, i) => v - b.tone[i]);
  const light = (shift[0] + shift[1] + shift[2]) / 3;
  if (Math.abs(light) > MAX_LIGHT_SHIFT) return false;
  if (shift.some((v) => Math.abs(v - light) > MAX_HUE_SHIFT)) return false;
  if (a.energy < 0.01 && b.energy < 0.01) return true;
  const dot = a.shape.reduce((s, v, i) => s + v * b.shape[i], 0);
  return dot / (a.energy * b.energy || 1) > LIKENESS;
}

const cacheKey = (id: string) => `look2.${id}`;

/** Where a small copy can be decoded from, or null when that would need a download. */
async function readableUri(id: string) {
  if (Platform.OS !== 'ios') return id;
  // iOS ignores the size limit for ph:// addresses and decodes the whole photo; a file honours it.
  const asset = new Asset(id);
  return (await asset.getIsInCloud()) ? null : asset.getUri();
}

async function fingerprint(a: PhotoAsset) {
  const uri = await readableUri(a.id);
  if (!uri) return;
  const image = await Image.loadAsync({ uri }, { maxWidth: 64, maxHeight: 64 });
  try {
    const hash = await Image.generateBlurhashAsync(image, [5, 5]);
    if (hash) storage.set(cacheKey(a.id), hash);
  } finally {
    image.release();
  }
}

/** Photos with another photo close enough in time to be worth comparing. */
function candidates(sorted: PhotoAsset[]) {
  const images = sorted.filter((a) => a.mediaType === 'image');
  return images.filter(
    (a, i) =>
      (i > 0 && a.createdAt - images[i - 1].createdAt < WINDOW_MS) ||
      (i < images.length - 1 && images[i + 1].createdAt - a.createdAt < WINDOW_MS),
  );
}

/** Whether two images are shots of one thing. Fingerprints decide; without them, only a rapid burst counts. */
function similar(a: PhotoAsset, b: PhotoAsset, looks: Map<string, Fingerprint>) {
  if (a.mediaType !== 'image' || b.mediaType !== 'image') return false;
  const x = looks.get(a.id);
  const y = looks.get(b.id);
  if (x && y) return looksAlike(x, y);
  return (
    Math.abs(a.createdAt - b.createdAt) < BURST_MS && a.isScreenshot === b.isScreenshot &&
    a.width === b.width && a.height === b.height
  );
}

function group(sorted: PhotoAsset[], looks: Map<string, Fingerprint>): PhotoGroup[] {
  const groups: PhotoGroup[] = [];
  // Recent stacks stay open, so one different shot in between does not split a series.
  let open: PhotoGroup[] = [];
  for (const a of sorted) {
    open = open.filter((g) => a.createdAt - g.assets[g.assets.length - 1].createdAt < WINDOW_MS);
    // Alike with every shot in the stack, not just the latest: small steps can't add up to a
    // different photo, and all of them match the best one, whichever gets starred.
    const home = open.find((g) => g.assets.length < MAX_GROUP && g.assets.every((b) => similar(a, b, looks)));
    if (home) {
      home.assets.push(a);
    } else {
      const fresh = { key: a.id, assets: [a] };
      groups.push(fresh);
      open.push(fresh);
    }
  }
  return groups;
}

const byTime = (assets: PhotoAsset[]) => [...assets].sort((a, b) => a.createdAt - b.createdAt);

/** Fingerprints what is missing. Returns when all are done or `live` turns false. */
function compare(sorted: PhotoAsset[], live: () => boolean) {
  const todo = candidates(sorted).filter((a) => !storage.contains(cacheKey(a.id)));
  const work = async () => {
    for (let a = todo.shift(); a && live(); a = todo.shift()) {
      // An unreadable or offline photo simply stays out of the comparison.
      await fingerprint(a).catch(() => {});
    }
  };
  return Promise.all(Array.from({ length: WORKERS }, work));
}

function looksOf(sorted: PhotoAsset[]) {
  const looks = new Map<string, Fingerprint>();
  for (const a of candidates(sorted)) {
    const hash = storage.getString(cacheKey(a.id));
    if (hash) looks.set(a.id, decode(hash));
  }
  return looks;
}

/** Every stack of similar shots in these photos, newest first. */
export async function findSimilar(assets: PhotoAsset[], live: () => boolean) {
  const sorted = byTime(assets);
  await compare(sorted, live);
  return group(sorted, looksOf(sorted)).filter((g) => g.assets.length > 1).reverse();
}

/** Starts comparing a month once it has been on show for a moment. Returns a stop function. */
export function compareAhead(assets: PhotoAsset[]) {
  let live = true;
  const pause = setTimeout(() => compare(byTime(assets), () => live), 700);
  return () => { live = false; clearTimeout(pause); };
}

/** Stacks of similar shots, found on the device. `ready` is false while photos are compared. */
export function useSimilarGroups(assets: PhotoAsset[]) {
  const sorted = useMemo(() => byTime(assets), [assets]);
  // The first look at a month decides when to stop waiting; deletions later never re-wait.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    const patience = setTimeout(() => live && setReady(true), PATIENCE_MS);
    compare(sorted, () => live).then(() => live && setReady(true));
    return () => { live = false; clearTimeout(patience); };
  }, [sorted]);

  const groups = useMemo(() => {
    if (!ready) return [];
    return group(sorted, looksOf(sorted));
  }, [ready, sorted]);
  return { groups, ready };
}

/** The shot to keep: the user's pick, else a favorite, else the last of the series. */
export function bestOf(assets: PhotoAsset[], picked?: string): PhotoAsset {
  return (
    assets.find((a) => a.id === picked) ??
    assets.find((a) => a.isFavorite) ??
    assets[assets.length - 1]
  );
}

export const dayLabel = (a: PhotoAsset) => `${a.month}.${a.day}`;
export const durationLabel = (sec: number) =>
  `${Math.floor(Math.round(sec) / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;
export const extensionOf = (a: PhotoAsset) => {
  const dot = a.filename.lastIndexOf('.');
  return dot > 0 ? a.filename.slice(dot + 1).toUpperCase() : a.mediaType.toUpperCase();
};
