import { scan, type Live } from '@/engine/scan';
import { storage, type PhotoAsset } from '@/lib/media';
import PhotoEngine from '@/modules/photo-engine';

/** First look: 16 x 16 grey values. Final check: 64 x 64, which tells two pages of text apart. */
const SMALL = 16;
const FINE = 64;
const SMALL_LIMIT = 3;
const FINE_LIMIT = 2;
const FINE_PEAK = 40;
/** Two shots seconds apart are a series, not copies; those are in Similar. */
const SERIES_MS = 10_000;

const key = (id: string) => `tiny1.${id}`;
const pairKey = (a: string, b: string) => `same1.${[a, b].sort().join('|')}`;

async function grey(id: string, side: number) {
  const px = await PhotoEngine!.pixelsAsync(id, side, side);
  const out = new Uint8Array(side * side);
  for (let i = 0; i < out.length; i++) out[i] = Math.round(px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11);
  return out;
}

function meanGap(a: Uint8Array, b: Uint8Array, limit: number) {
  const most = limit * a.length;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += Math.abs(a[i] - b[i]);
    if (sum > most) return Infinity;
  }
  return sum / a.length;
}

async function identical(a: PhotoAsset, b: PhotoAsset) {
  const known = storage.getBoolean(pairKey(a.id, b.id));
  if (known !== undefined) return known;
  const [x, y] = await Promise.all([grey(a.id, FINE), grey(b.id, FINE)]);
  const same = meanGap(x, y, FINE_LIMIT) <= FINE_LIMIT && !x.some((v, i) => Math.abs(v - y[i]) > FINE_PEAK);
  storage.set(pairKey(a.id, b.id), same);
  return same;
}

export function findCopies(photos: PhotoAsset[], live: Live, onStep?: () => void) {
  if (!PhotoEngine) return Promise.resolve();
  const todo = photos.filter((a) => !storage.contains(key(a.id)));
  return scan(todo, 3, live, async (a) => {
    storage.set(key(a.id), (await grey(a.id, SMALL)).buffer as ArrayBuffer);
  }, onStep);
}

const shape = (a: PhotoAsset) => (a.width && a.height ? a.width / a.height : 0);

/** Groups of the same picture saved more than once, whatever its size or date. */
export async function duplicates(photos: PhotoAsset[], live: Live): Promise<PhotoAsset[][]> {
  if (!PhotoEngine) return [];
  const seen = photos.flatMap((a) => {
    const data = storage.getBuffer(key(a.id));
    if (!data) return [];
    const px = new Uint8Array(data);
    return [{ a, px, mean: px.reduce((s, v) => s + v, 0) / px.length }];
  }).sort((x, y) => x.mean - y.mean);

  const group = new Map<string, PhotoAsset[]>();
  for (let i = 0; i < seen.length && live(); i++) {
    if (i % 200 === 0) await new Promise((done) => setTimeout(done, 0));
    for (let j = i + 1; j < seen.length && seen[j].mean - seen[i].mean <= SMALL_LIMIT; j++) {
      const [a, b] = [seen[i].a, seen[j].a];
      if (a.mediaType !== b.mediaType || Math.abs(shape(a) - shape(b)) > 0.02) continue;
      if (a.mediaType === 'video' && Math.abs(a.durationSec - b.durationSec) > 0.2) continue;
      const apart = Math.abs(a.createdAt - b.createdAt);
      if (apart > 1000 && apart < SERIES_MS) continue;
      if (group.get(a.id) && group.get(a.id) === group.get(b.id)) continue;
      if (meanGap(seen[i].px, seen[j].px, SMALL_LIMIT) > SMALL_LIMIT) continue;
      if (!(await identical(a, b).catch(() => false))) continue;
      const all = [...new Set([...(group.get(a.id) ?? [a]), ...(group.get(b.id) ?? [b])])];
      for (const p of all) group.set(p.id, all);
    }
  }
  return [...new Set(group.values())].map((g) => g.sort((a, b) => b.createdAt - a.createdAt))
    .sort((a, b) => b[0].createdAt - a[0].createdAt);
}
