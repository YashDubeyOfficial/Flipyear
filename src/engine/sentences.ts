import { Platform } from 'react-native';
import RNBlobUtil from 'react-native-blob-util';
import {
  createImageEmbedder, createTextEmbedder, download, models, setTelemetryEnabled, type TextEmbedder,
} from 'react-native-executorch';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { scan, type Live } from '@/engine/scan';
import { storage, type PhotoAsset } from '@/lib/media';
import PhotoEngine from '@/modules/photo-engine';

// The library reports downloads to its makers unless told not to.
setTelemetryEnabled(false);

/** CLIP ViT-B/32 (OpenAI, MIT) describes pictures and sentences with numbers that can be compared. */
const PICTURES = models.imageEmbeddings.CLIP_VIT_BASE_PATCH32.XNNPACK_INT8;
const WORDS = models.textEmbeddings.CLIP_VIT_BASE_PATCH32_TEXT.XNNPACK_INT8;
export const DOWNLOAD_MB = 162;
/** Pictures are read a little larger than the 224 pixels the model looks at. */
const SIDE = 336;
/** The largest part of these unit vectors stays below 1, most are near 0.04. */
const PACK = 127;

/** Kept apart: with many photos this is far larger than everything else the app remembers. */
const vectors = createMMKV({ id: 'sentence-search' });
const key = (id: string) => `clip1.${id}`;

const FLAG = 'sentences';
/** 'asked' means "Not now": word search goes on and the question is not put again. */
type Status = 'new' | 'asked' | 'downloading' | 'failed' | 'ready';
type State = { status: Status; progress: number };

const kept = storage.getString(FLAG);
export const useSentences = create<State>(() => ({
  // A download that was cut off can be picked up where it stopped.
  status: kept === 'ready' || kept === 'asked' ? kept : kept === 'downloading' ? 'failed' : 'new',
  progress: 0,
}));

const setStatus = (status: Status) => {
  storage.set(FLAG, status);
  useSentences.setState({ status });
};

export const notNow = () => setStatus('asked');

let stop: AbortController | undefined;
type Files = { pictures: typeof PICTURES; words: typeof WORDS };
/** Where the models are on this phone. Without a network this still answers once they are downloaded. */
const files = (options?: Parameters<typeof download>[1]): Promise<Files> => download({ pictures: PICTURES, words: WORDS }, options);

/** Only called when the owner agreed to the download. */
export async function getSentences() {
  if (useSentences.getState().status === 'downloading') return;
  const mine = (stop = new AbortController());
  useSentences.setState({ progress: 0 });
  setStatus('downloading');
  try {
    const got = await files({
      signal: mine.signal,
      onProgress: (progress) => { if (!mine.signal.aborted) useSentences.setState({ progress }); },
    });
    if (mine.signal.aborted) return;
    if (Platform.OS === 'ios') PhotoEngine?.skipBackup?.(folderOf(got));
    setStatus('ready');
  } catch (e) {
    if (mine.signal.aborted) return;
    console.warn('The search model could not be downloaded', e);
    setStatus('failed');
  }
}

export function cancelSentences() {
  stop?.abort();
  setStatus('asked');
}

const folderOf = (got: Files) => String(got.pictures.modelPath).replace('file://', '').replace(/\/[^/]*$/, '');

/** Takes the model and everything worked out with it off the phone again. */
export async function removeSentences() {
  stop?.abort();
  const ready = useSentences.getState().status === 'ready';
  setStatus('asked');
  await letGo();
  vectors.clearAll();
  if (ready) await RNBlobUtil.fs.unlink(folderOf(await files())).catch((e) => console.warn('The search model is still there', e));
}

/** Describes every photo not looked at before. Does nothing without the model. */
export async function describe(photos: PhotoAsset[], live: Live, onStep?: () => void) {
  if (!PhotoEngine || useSentences.getState().status !== 'ready') return;
  const engine = PhotoEngine;
  const todo = photos.filter((a) => !vectors.contains(key(a.id)));
  if (!todo.length) return;
  const net = await createImageEmbedder((await files()).pictures);
  try {
    await scan(todo, 1, live, async (a) => {
      const data = await engine.pixelsAsync(a.id, SIDE, SIDE);
      const v = unit(await net.embed({ data, width: SIDE, height: SIDE, format: 'rgba', layout: 'hwc' }));
      vectors.set(key(a.id), Int8Array.from(v, (x) => Math.round(x * PACK)).buffer as ArrayBuffer);
    }, onStep);
  } finally {
    net.dispose();
  }
}

function unit(v: Float32Array) {
  const length = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / length);
}

let net: Promise<TextEmbedder> | undefined;
const words = () => (net ??= files().then((f) => createTextEmbedder(f.words)).catch((e) => {
  net = undefined;
  throw e;
}));

/** Frees the memory the text model takes. It comes back with the next search. */
export async function letGo() {
  const old = net;
  net = undefined;
  (await old?.catch(() => undefined))?.dispose();
}

/**
 * Every sentence gives even unrelated photos some score, so each photo is also scored against plain
 * "a photo", and only the difference counts. Measured on 175 sample photos and 28 sentences: things
 * in the library led by 0.031 or more, things that were not in it by 0.016 or less.
 */
const LEAD = 0.024;
/** A match has to reach this share of the best photo's lead. */
const SHARE = 0.5;
const MOST = 60;
const PLAIN = ['a photo', 'a photo of something', 'a picture', 'a photo of a thing', 'an image'];
let plain: Float32Array | null = null;

/** The average of the plain sentences. */
async function plainWords() {
  if (plain) return plain;
  const net = await words();
  const sum = new Float32Array(512);
  for (const text of PLAIN) unit(await net.embed(text)).forEach((x, i) => (sum[i] += x / PLAIN.length));
  return (plain = sum);
}

/** How much better a photo fits the sentence than it fits "a photo". */
function leadOf(q: Float32Array, base: Float32Array, id: string) {
  const data = vectors.getBuffer(key(id));
  if (!data) return null;
  const v = new Int8Array(data);
  let [dot, size] = [0, 0];
  for (let i = 0; i < v.length; i++) {
    dot += v[i] * (q[i] - base[i]);
    size += v[i] * v[i];
  }
  return dot / (Math.sqrt(size) || 1);
}

/** Photos out of `among` that fit the sentence, best first. The best of the whole library sets the bar. */
export async function searchSentence(text: string, library: PhotoAsset[], among: (a: PhotoAsset) => boolean): Promise<PhotoAsset[]> {
  if (!text || useSentences.getState().status !== 'ready') return [];
  const base = await plainWords();
  const q = unit(await (await words()).embed(`a photo of ${text}`));
  const scored = library
    .flatMap((a) => {
      const lead = leadOf(q, base, a.id);
      return lead === null ? [] : [{ a, lead }];
    })
    .sort((x, y) => y.lead - x.lead);
  if (!scored.length || scored[0].lead < LEAD) return [];
  const least = scored[0].lead * SHARE;
  return scored.filter((s) => s.lead >= least && among(s.a)).slice(0, MOST).map((s) => s.a);
}
