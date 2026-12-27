import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { duringSystemPrompt } from '@/lib/lock';
import { deleteAssets, useLibrary, type PhotoAsset } from '@/lib/media';
import PhotoEngine from '@/modules/photo-engine';

/**
 * What was deleted and can still be recovered.
 *
 * Android 11 and later: the phone's own bin, which apps can list, restore from and empty.
 * iPhone: no app may see or restore what is in Recently Deleted. So Flipsy remembers what it
 * deleted, with a small picture of each, and Photos does the recovering.
 */
export type BinItem = {
  id: string;
  /** Address of the picture to show, or null when there is none. */
  picture: string | null;
  video: boolean;
  durationSec: number;
  /** When the phone removes it for good, epoch ms. */
  leavesAt: number;
};

const onIOS = Platform.OS === 'ios';
const DAY_MS = 86_400_000;
const KEPT_DAYS = 30;
const WORKERS = 4;

/** Whether deleted items stay recoverable on this phone. */
export const HAS_BIN = onIOS ? !!PhotoEngine?.keepPictureAsync : !!PhotoEngine?.hasBin;

const store = createMMKV({ id: 'bin' });
/** iOS: the file name of the picture, not its path. The app's folder moves with updates. */
type Kept = Omit<BinItem, 'picture'> & { file: string | null };

function readKept(): Kept[] {
  try { return JSON.parse(store.getString('items') ?? '[]'); } catch { return []; }
}
const writeKept = (items: Kept[]) => store.set('items', JSON.stringify(items));

const folder = () => new Directory(Paths.document, 'bin');
const fileOf = (name: string) => new File(folder(), name);
const fileName = (id: string) => `${id.replace(/[^A-Za-z0-9]/g, '-')}.jpg`;

function dropPictures(names: (string | null)[]) {
  for (const name of names) {
    if (!name) continue;
    try { const file = fileOf(name); if (file.exists) file.delete(); } catch { /* Tried again with the next clean-up. */ }
  }
}

/** Small pictures for the bin. One that cannot be made never stops a deletion. */
async function keepPictures(assets: PhotoAsset[]) {
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true });
  const names: Record<string, string> = {};
  const queue = [...assets];
  const work = async () => {
    for (let a = queue.pop(); a; a = queue.pop()) {
      const name = fileName(a.id);
      try {
        await PhotoEngine!.keepPictureAsync!(a.id, decodeURIComponent(fileOf(name).uri.replace('file://', '')));
        names[a.id] = name;
      } catch { /* Shown without a picture. */ }
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, work));
  return names;
}

/** Android's own question comes first. False when the owner said no. */
const askBin = (ids: string[], action: 'bin' | 'restore' | 'delete') =>
  duringSystemPrompt(() => PhotoEngine!.binAsync!(ids, action));

/** Deletes after the phone's own question. Throws when nothing was deleted. */
export async function moveToBin(assets: PhotoAsset[]) {
  const ids = assets.map((a) => a.id);
  if (!HAS_BIN) return deleteAssets(ids);
  if (!onIOS) {
    if (!(await askBin(ids, 'bin'))) throw new Error('Not allowed');
    return;
  }
  const names = await keepPictures(assets).catch((): Record<string, string> => ({}));
  try {
    await deleteAssets(ids);
  } catch (e) {
    dropPictures(Object.values(names));
    throw e;
  }
  const gone = new Set(ids);
  const leavesAt = Date.now() + KEPT_DAYS * DAY_MS;
  writeKept([
    ...assets.map((a): Kept => ({
      id: a.id, file: names[a.id] ?? null, video: a.mediaType === 'video', durationSec: a.durationSec, leavesAt,
    })),
    ...readKept().filter((k) => !gone.has(k.id)),
  ]);
}

/** iOS: leaves out what was recovered in Photos and what is gone for good. */
async function sweep() {
  const kept = readKept();
  if (!kept.length) return { left: kept, back: 0 };
  const present = new Set(await PhotoEngine!.presentAsync!(kept.map((k) => k.id)));
  const now = Date.now();
  const left = kept.filter((k) => !present.has(k.id) && k.leavesAt > now);
  if (left.length < kept.length) {
    const stay = new Set(left.map((k) => k.id));
    writeKept(left);
    dropPictures(kept.filter((k) => !stay.has(k.id)).map((k) => k.file));
  }
  return { left, back: present.size };
}

/** On every start, so pictures of items that are gone for good do not stay behind. */
export function tidyBin() {
  if (HAS_BIN && onIOS) sweep().catch(() => undefined);
}

type State = { status: 'loading' | 'ready' | 'error'; items: BinItem[] };
export const useBin = create<State>(() => ({ status: 'loading', items: [] }));

export async function refreshBin() {
  if (!HAS_BIN) { useBin.setState({ status: 'ready', items: [] }); return; }
  try {
    if (onIOS) {
      const { left, back } = await sweep();
      useBin.setState({
        status: 'ready', items: left.map(({ file, ...k }) => ({ ...k, picture: file ? fileOf(file).uri : null })),
      });
      // Recovered in Photos: they belong in the books again.
      if (back) useLibrary.getState().scan();
    } else {
      const items = await PhotoEngine!.binnedAsync!();
      useBin.setState({ status: 'ready', items: items.map((i) => ({ ...i, picture: i.id })) });
    }
  } catch (e) {
    console.warn('The bin could not be read', e);
    useBin.setState({ status: 'error' });
  }
}

/** Android: puts items back where they were. False when the owner said no. */
export async function restore(ids: string[]) {
  if (!(await askBin(ids, 'restore'))) return false;
  await refreshBin();
  useLibrary.getState().scan();
  return true;
}

/** Android: removes items for good and frees their space. */
export async function deleteForGood(ids: string[]) {
  if (!(await askBin(ids, 'delete'))) return false;
  await refreshBin();
  return true;
}

/** iOS: forgets the pictures. What is in Recently Deleted stays there. */
export function clearList() {
  dropPictures(readKept().map((k) => k.file));
  writeKept([]);
  useBin.setState({ items: [] });
}

/** Whole days until an item is gone, never below 1. */
export const daysLeft = (item: BinItem) => Math.max(1, Math.ceil((item.leavesAt - Date.now()) / DAY_MS));
