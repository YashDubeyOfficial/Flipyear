import { Asset } from 'expo-asset';
import { loadTensorflowModel, type TfliteModel } from 'react-native-fast-tflite';

import { groupFaces, placeFaces, type Face, type Group } from '@/engine/faceGroups';
import { scan, type Live } from '@/engine/scan';
import { storage, type PhotoAsset } from '@/lib/media';
import PhotoEngine, { type Face as Crop } from '@/modules/photo-engine';

/** SFace (OpenCV Zoo, Apache 2.0) turns a face into this many numbers, alike for the same person. */
const SIZE = 128;
/** The largest part of such a unit vector is around 0.4. */
const PACK = 300;
const MIN_PHOTOS = 3;
/** Unclear faces are left out before sorting, so they cannot tie two people together. */
const MAX_TURN = 60;
const MAX_MISFIT = 8;
const MIN_DETAIL = 0.007;
/** Everything is sorted from scratch once this share of the faces is new. */
const STALE = 0.2;

const key = (id: string) => `face2.${id}`;
const spotKey = (id: string) => `spot2.${id}`;
const GROUPS = 'people1';

type Spot = { x: number; y: number; size: number };
type Saved = { sorted: number; groups: { key: string; ids: string[] }[] };
export type Person = { key: string; photos: PhotoAsset[]; spot: Spot };

let model: Promise<TfliteModel> | undefined;
/** Android release builds keep the model as a resource without a file address, so it is copied out to a file first. */
async function loadModel() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro bundles the model through require.
  const [file] = await Asset.loadAsync(require('@/assets/models/sface.tflite'));
  return loadTensorflowModel({ url: file.localUri ?? file.uri }, []);
}
const sface = () => (model ??= loadModel().catch((e) => {
  model = undefined;
  throw e;
}));

/** How much fine detail the middle of the face has. Low for blurred and very small faces. */
function detail(pixels: Uint8Array) {
  const [w, x0, x1, y0, y1] = [112, 20, 92, 20, 104];
  const grey = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
  };
  let [n, sum, squares, edge, edges] = [0, 0, 0, 0, 0];
  for (let y = y0 + 1; y < y1 - 1; y++) {
    for (let x = x0 + 1; x < x1 - 1; x++) {
      const g = grey(x, y);
      const e = 4 * g - grey(x - 1, y) - grey(x + 1, y) - grey(x, y - 1) - grey(x, y + 1);
      n++;
      sum += g;
      squares += g * g;
      edge += e;
      edges += e * e;
    }
  }
  return (edges / n - (edge / n) ** 2) / Math.max(1, squares / n - (sum / n) ** 2);
}

const clear = (face: Crop) => face.turn <= MAX_TURN && face.misfit <= MAX_MISFIT && detail(face.pixels) >= MIN_DETAIL;

/** The numbers for one face, scaled to length 1 and packed into bytes. */
async function embed(net: TfliteModel, pixels: Uint8Array) {
  // The model takes plain 0..255 colours and scales them itself.
  const input = new Float32Array((pixels.length / 4) * 3);
  for (let i = 0, j = 0; i < pixels.length; i += 4) {
    input[j++] = pixels[i];
    input[j++] = pixels[i + 1];
    input[j++] = pixels[i + 2];
  }
  const out = new Float32Array((await net.run([input.buffer]))[0]);
  const length = Math.sqrt(out.reduce((s, v) => s + v * v, 0)) || 1;
  return Int8Array.from(out, (v) => Math.max(-127, Math.min(127, Math.round((v / length) * PACK))));
}

/** Finds the clear faces with the phone's own detector and describes each with SFace. */
export async function findFaces(photos: PhotoAsset[], live: Live, onStep?: () => void) {
  if (!PhotoEngine) return;
  const engine = PhotoEngine;
  const todo = photos.filter((a) => a.mediaType === 'image' && !a.isScreenshot && !storage.contains(key(a.id)));
  if (!todo.length) return;
  const net = await sface();
  await scan(todo, 1, live, async (a) => {
    const faces = (await engine.facesAsync(a.id)).filter(clear);
    const all = new Int8Array(faces.length * SIZE);
    for (const [i, face] of faces.entries()) all.set(await embed(net, face.pixels), i * SIZE);
    storage.set(spotKey(a.id), JSON.stringify(faces.map(({ x, y, size }) => ({ x, y, size }))));
    storage.set(key(a.id), all.buffer as ArrayBuffer);
  }, onStep);
}

/** Every face found in these photos. */
function facesOf(photos: PhotoAsset[]) {
  const faces: Face[] = [];
  for (const a of photos) {
    const data = storage.getBuffer(key(a.id));
    if (!data?.byteLength) continue;
    const all = new Int8Array(data);
    for (let f = 0; f * SIZE < all.length; f++) {
      const v = Float32Array.from(all.subarray(f * SIZE, (f + 1) * SIZE));
      const length = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
      for (let i = 0; i < SIZE; i++) v[i] /= length;
      faces.push({ id: `${a.id}.${f}`, photo: a.id, at: a.createdAt, v });
    }
  }
  return faces;
}

function readSaved(): Saved {
  const text = storage.getString(GROUPS);
  return text ? JSON.parse(text) : { sorted: 0, groups: [] };
}

function toPeople(groups: { key: string; ids: string[] }[], photos: PhotoAsset[]): Person[] {
  const byId = new Map(photos.map((a) => [a.id, a]));
  const list: Person[] = [];
  for (const g of groups) {
    const found = g.ids.flatMap((id) => {
      const cut = id.lastIndexOf('.');
      const a = byId.get(id.slice(0, cut));
      const spots: Spot[] = a && g.ids.length >= MIN_PHOTOS ? JSON.parse(storage.getString(spotKey(a.id)) ?? '[]') : [];
      const spot = spots[Number(id.slice(cut + 1))];
      return a && spot ? [{ a, spot }] : [];
    });
    if (found.length < MIN_PHOTOS) continue;
    // The largest face goes first: it is the album's cover.
    const cover = found.reduce((m, f) => (f.spot.size > m.spot.size ? f : m));
    const rest = found.map((f) => f.a).filter((a) => a.id !== cover.a.id).sort((a, b) => b.createdAt - a.createdAt);
    list.push({ key: g.key, spot: cover.spot, photos: [cover.a, ...rest] });
  }
  return list.sort((a, b) => b.photos.length - a.photos.length);
}

/** The people found last time, most photographed first. */
export const keptPeople = (photos: PhotoAsset[]) => toPeople(readSaved().groups, photos);

/** Sorts new faces to the people already known, or everything again when much is new. */
export async function sortPeople(photos: PhotoAsset[], live: Live): Promise<Person[] | null> {
  const faces = facesOf(photos);
  const saved = readSaved();
  const byId = new Map(faces.map((f) => [f.id, f]));
  const known: Group[] = saved.groups
    .map((g) => ({ key: g.key, faces: g.ids.flatMap((id) => byId.get(id) ?? []) }))
    .filter((g) => g.faces.length);
  const placed = new Set(known.flatMap((g) => g.faces.map((f) => f.id)));
  const fresh = faces.filter((f) => !placed.has(f.id));
  if (!fresh.length) return toPeople(saved.groups, photos);

  let groups: Group[];
  let { sorted } = saved;
  if (Math.abs(faces.length - sorted) > faces.length * STALE) {
    const all = await groupFaces(faces, live);
    if (!all) return null;
    // A person keeps the album they had, so an open album stays the same one.
    const before = new Map(known.flatMap((g) => g.faces.map((f) => [f.id, g.key] as const)));
    const taken = new Set<string>();
    groups = all.sort((a, b) => b.length - a.length).map((list) => {
      const old = list.map((f) => before.get(f.id)).find((k) => k && !taken.has(k)) ?? list[0].id;
      const own = taken.has(old) ? list[0].id : old;
      taken.add(own);
      return { key: own, faces: list };
    });
    sorted = faces.length;
  } else {
    const alone = placeFaces(known, fresh);
    // Faces that fit nobody may still be a new person together with other single faces.
    const single = known.filter((g) => g.faces.length < MIN_PHOTOS);
    const again = await groupFaces([...alone, ...single.flatMap((g) => g.faces)], live);
    if (!again) return null;
    groups = [...known.filter((g) => g.faces.length >= MIN_PHOTOS), ...again.map((list) => ({ key: list[0].id, faces: list }))];
  }
  const next = groups.map((g) => ({ key: g.key, ids: g.faces.map((f) => f.id) }));
  storage.set(GROUPS, JSON.stringify({ sorted, groups: next } satisfies Saved));
  return toPeople(next, photos);
}
