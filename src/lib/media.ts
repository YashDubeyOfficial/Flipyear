import {
  Asset,
  AssetField,
  MediaSubtype,
  MediaType,
  Query,
  addListener,
  getPermissionsAsync,
  presentPermissionsPicker,
  requestPermissionsAsync,
  type AssetMetadata,
} from 'expo-media-library';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { duringSystemPrompt } from './lock';

export const storage = createMMKV({ id: 'flipsy' });

export type PhotoAsset = {
  id: string;
  filename: string;
  mediaType: 'image' | 'video';
  width: number;
  height: number;
  durationSec: number;
  /** epoch ms */
  createdAt: number;
  year: number;
  month: number; // 1-12
  day: number;
  isFavorite: boolean;
  isScreenshot: boolean;
  isScreenRecording: boolean;
  isLive: boolean;
  /** Estimated bytes. MediaLibrary SDK 58 exposes no file size. */
  estBytes: number;
};

export type YearGroup = {
  year: number;
  assets: PhotoAsset[];
  cover: PhotoAsset;
  /** Up to two more photos, for the pages behind the cover. */
  pages: PhotoAsset[];
  months: Map<number, PhotoAsset[]>;
  estBytes: number;
};

const PAGE = 500;

function estimateBytes(m: AssetMetadata): number {
  const px = (m.width ?? 1080) * (m.height ?? 1350);
  if (m.mediaType === MediaType.VIDEO) {
    // ~2.5 MB per 10s at typical phone bitrates; labelled estimate in UI.
    return Math.round((seconds(m) / 10) * 2.5 * 1024 * 1024);
  }
  // JPEG/HEIC roughly 0.35 bytes/px for camera photos, less for screenshots.
  const isShot = m.mediaSubtypes?.includes(MediaSubtype.SCREENSHOT);
  return Math.round(px * (isShot ? 0.18 : 0.35));
}

/** The docs say seconds, but both platforms report whole milliseconds. */
function seconds(m: AssetMetadata) { return (m.duration ?? 0) / 1000; }

/** Epoch ms from a value in seconds or ms, or null when it is missing or nonsense. */
function usableDate(value: number | null): number | null {
  if (!value) return null;
  const ms = value > 1e11 ? value : value * 1000;
  const year = new Date(ms).getFullYear();
  return year >= 1980 && year <= new Date().getFullYear() + 1 ? ms : null;
}

/** Noon on the day in names like IMG_20231205_101500.jpg, IMG-20231205-WA0001.jpg and Screenshot_2023-12-05.png. */
function dateInName(name: string | null): number | null {
  const found = name?.match(/(?:^|\D)(20\d\d)([-_.]?)(0[1-9]|1[0-2])\2(0[1-9]|[12]\d|3[01])(?!\d)/);
  return found ? usableDate(new Date(Number(found[1]), Number(found[3]) - 1, Number(found[4]), 12).getTime()) : null;
}

/** The capture date, or the best guess: chat images, downloads and restored backups often have none. */
function dateOf(m: AssetMetadata): number | null {
  const taken = usableDate(m.creationTime);
  if (taken !== null) return taken;
  const changed = usableDate(m.modificationTime);
  const named = dateInName(m.filename);
  // A restored backup counts as changed today, so an earlier day in the name is closer to the truth.
  return named !== null && (changed === null || changed - named > 86_400_000) ? named : changed;
}

function toPhoto(m: AssetMetadata): PhotoAsset | null {
  if (m.mediaType !== MediaType.IMAGE && m.mediaType !== MediaType.VIDEO) return null;
  const createdAt = dateOf(m);
  if (createdAt === null) return null;
  const d = new Date(createdAt);
  return {
    id: m.id,
    filename: m.filename ?? '',
    mediaType: m.mediaType === MediaType.VIDEO ? 'video' : 'image',
    width: m.width ?? 0,
    height: m.height ?? 0,
    durationSec: seconds(m),
    createdAt,
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
    isFavorite: m.isFavorite,
    isScreenshot: !!m.mediaSubtypes?.includes(MediaSubtype.SCREENSHOT),
    isScreenRecording: !!m.mediaSubtypes?.includes(MediaSubtype.SCREEN_RECORDING),
    isLive: !!m.mediaSubtypes?.includes(MediaSubtype.LIVE_PHOTO),
    estBytes: estimateBytes(m),
  };
}

async function ensurePermission() {
  const current = await getPermissionsAsync(false, ['photo', 'video']);
  if (current.granted) return current;
  return duringSystemPrompt(() => requestPermissionsAsync(false, ['photo', 'video']));
}

async function scanLibrary(onProgress?: (count: number) => void): Promise<PhotoAsset[]> {
  const all: PhotoAsset[] = [];
  let offset = 0;
  for (;;) {
    const page = await new Query()
      .within(AssetField.MEDIA_TYPE, [MediaType.IMAGE, MediaType.VIDEO])
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .limit(PAGE)
      .offset(offset)
      .exeForMetadata();
    for (const m of page) {
      const p = toPhoto(m);
      if (p) all.push(p);
    }
    onProgress?.(all.length);
    if (page.length < PAGE) break;
    offset += PAGE;
  }
  // Photos without a capture date come out of order.
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

/** Two photos from elsewhere in the year: other months first, favourites before the rest, screenshots only if need be. */
function pagesBehind(cover: PhotoAsset, list: PhotoAsset[]) {
  const pages: PhotoAsset[] = [];
  const rank = (a: PhotoAsset) =>
    (a.isScreenshot || a.mediaType === 'video' ? 4 : 0) + (a.isFavorite ? 0 : 1)
    + ([cover, ...pages].some((p) => p.month === a.month) ? 2 : 0);
  while (pages.length < 2) {
    let best: PhotoAsset | undefined;
    for (const a of list) if (a !== cover && !pages.includes(a) && (!best || rank(a) < rank(best))) best = a;
    if (!best) break;
    pages.push(best);
  }
  return pages;
}

function groupByYear(assets: PhotoAsset[]): YearGroup[] {
  const byYear = new Map<number, PhotoAsset[]>();
  for (const a of assets) {
    const list = byYear.get(a.year) ?? [];
    list.push(a);
    byYear.set(a.year, list);
  }
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, list]) => {
      const months = new Map<number, PhotoAsset[]>();
      for (const a of list) {
        const ml = months.get(a.month) ?? [];
        ml.push(a);
        months.set(a.month, ml);
      }
      const cover = list.find((a) => a.isFavorite && a.mediaType === 'image') ?? list[0];
      return { year, assets: list, cover, pages: pagesBehind(cover, list), months, estBytes: sumBytes(list) };
    });
}

export const sumBytes = (list: PhotoAsset[]) => list.reduce((s, a) => s + a.estBytes, 0);

/** Suggested cleanup candidates: screenshots, recordings, long videos, same-day bursts. */
export function suggestedCandidates(assets: PhotoAsset[]): PhotoAsset[] {
  const byDay = new Map<string, PhotoAsset[]>();
  for (const a of assets) {
    const key = `${a.year}-${a.month}-${a.day}`;
    const list = byDay.get(key) ?? [];
    list.push(a);
    byDay.set(key, list);
  }
  const burstExtras = new Set<string>();
  for (const list of byDay.values()) {
    const sorted = [...list].sort((a, b) => a.createdAt - b.createdAt);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].createdAt - sorted[i - 1].createdAt < 10_000 && !sorted[i].isFavorite) {
        burstExtras.add(sorted[i].id);
      }
    }
  }
  return assets.filter(
    (a) =>
      a.isScreenshot ||
      a.isScreenRecording ||
      (a.mediaType === 'video' && a.durationSec > 60) ||
      burstExtras.has(a.id),
  );
}

export async function deleteAssets(ids: string[]): Promise<void> {
  // Platform shows its own confirmation (PhotoKit / MediaStore consent).
  await duringSystemPrompt(() => Asset.delete(ids.map((id) => new Asset(id))));
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
export const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

type LibraryState = {
  status: 'idle' | 'scanning' | 'ready' | 'denied' | 'error';
  assets: PhotoAsset[];
  years: YearGroup[];
  scannedCount: number;
  /** The user shared only selected photos, not the whole library. */
  limited: boolean;
  error?: string;
  scan: () => Promise<void>;
  /** Scans if access was granted meanwhile, for example in Settings. Never shows the system prompt. */
  recheckAccess: () => Promise<void>;
  /** Opens the system sheet for picking which photos are shared, then rescans. */
  chooseMorePhotos: () => Promise<void>;
  removeAssets: (ids: string[]) => void;
};

let pickerChange: ReturnType<typeof addListener> | undefined;

export const useLibrary = create<LibraryState>((set, get) => ({
  status: 'idle',
  assets: [],
  years: [],
  scannedCount: 0,
  limited: false,
  scan: async () => {
    if (get().status === 'scanning') return;
    set({ status: 'scanning', scannedCount: 0, error: undefined });
    try {
      const perm = await ensurePermission();
      if (!perm.granted) {
        set({ status: 'denied' });
        return;
      }
      set({ limited: perm.accessPrivileges === 'limited' });
      const assets = await scanLibrary((n) => set({ scannedCount: n }));
      set({ assets, years: groupByYear(assets), status: 'ready', scannedCount: assets.length });
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  },
  recheckAccess: async () => {
    const perm = await getPermissionsAsync(false, ['photo', 'video']);
    // With the same selected photos as before there is nothing new to read.
    if (perm.granted && !(get().limited && perm.accessPrivileges === 'limited')) await get().scan();
  },
  chooseMorePhotos: async () => {
    if (Platform.OS === 'ios') {
      // iOS returns as soon as the sheet opens, so wait for the library to report the new picks.
      pickerChange?.remove();
      pickerChange = addListener(() => {
        pickerChange?.remove();
        pickerChange = undefined;
        get().scan();
      });
      await presentPermissionsPicker();
      return;
    }
    await duringSystemPrompt(presentPermissionsPicker);
    await get().scan();
  },
  removeAssets: (ids) => {
    const drop = new Set(ids);
    const assets = get().assets.filter((a) => !drop.has(a.id));
    set({ assets, years: groupByYear(assets) });
  },
}));
