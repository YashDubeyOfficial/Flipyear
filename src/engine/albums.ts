import { create } from 'zustand';

import { duplicates, findCopies } from '@/engine/duplicates';
import { findLabels, subjects } from '@/engine/labels';
import { describe } from '@/engine/sentences';
import { findFaces, keptPeople, sortPeople, type Person } from '@/engine/people';
import { findLocations, trips } from '@/engine/trips';
import type { PhotoAsset } from '@/lib/media';
import { findSimilar } from '@/lib/similar';

export type AlbumKind = 'similar' | 'duplicates' | 'trips' | 'people' | 'subjects';
export type Album = {
  /** Stays the same between scans, so an open album keeps up with new results. */
  id: string;
  kind: AlbumKind;
  title: string;
  subtitle: string;
  photos: PhotoAsset[];
  /** Part of the cover to show, 0..1 of the photo. Set for people. */
  spot?: { x: number; y: number; size: number };
};

const MIN_SUBJECT = 3;

export const countLabel = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'item' : 'items'}`;

type State = {
  albums: Partial<Record<AlbumKind, Album[]>>;
  /** What is being looked for now, or null when everything is up to date. */
  step: { text: string; done: number; total: number } | null;
  /** Every kind of album was looked for at least once. What follows only helps the search. */
  sorted: boolean;
  /** Counts up when more is known about the photos, so an open search looks again. */
  labelled: number;
};

export const useAlbums = create<State>(() => ({ albums: {}, step: null, sorted: false, labelled: 0 }));

const put = (kind: AlbumKind, list: Album[]) => useAlbums.setState((s) => ({ albums: { ...s.albums, [kind]: list } }));

const putSubjects = (photos: PhotoAsset[]) => {
  put('subjects', subjects(photos, MIN_SUBJECT).map(({ topic, photos: list }) => ({
    id: `subjects-${topic.name}`, kind: 'subjects', title: topic.name, subtitle: countLabel(list.length), photos: list,
  })));
  relabel();
};

const relabel = () => useAlbums.setState((s) => ({ labelled: s.labelled + 1 }));

const putPeople = (list: Person[]) => put('people', list.map((p, i) => ({
  id: `people-${p.key}`, kind: 'people', title: `Person ${i + 1}`, subtitle: countLabel(p.photos.length), photos: p.photos, spot: p.spot,
})));

const putTrips = (photos: PhotoAsset[]) => put('trips', trips(photos).map((t) => ({
  id: `trips-${t.key}`, kind: 'trips', title: t.title, photos: t.photos,
  subtitle: `${t.year} · ${t.km.toLocaleString()} km from home`,
})));

let round = 0;
let current: PhotoAsset[] | undefined;

/**
 * Sorts the library into albums, one kind after the other. Everything found is remembered, so
 * later runs only look at new photos. Returns at once; results arrive in `useAlbums`.
 */
export function buildAlbums(photos: PhotoAsset[]) {
  if (current === photos) return;
  current = photos;
  const mine = ++round;
  const live = () => mine === round;

  const stage = async (text: string, work: (onStep: () => void) => Promise<unknown>, refresh?: () => void) => {
    if (!live()) return;
    let done = 0;
    let shown = Date.now();
    useAlbums.setState({ step: { text, done: 0, total: photos.length } });
    await work(() => {
      done += 1;
      if (!live() || Date.now() - shown < 1500) return;
      shown = Date.now();
      useAlbums.setState({ step: { text, done, total: photos.length } });
      refresh?.();
    });
  };

  const run = async () => {
    // Results kept from last time go up first.
    putTrips(photos);
    putPeople(keptPeople(photos));
    putSubjects(photos);

    await stage('Looking for similar shots', async () => {
      const groups = await findSimilar(photos, live);
      if (!live()) return;
      const list = groups.flatMap((g) => g.assets);
      put('similar', list.length ? [{
        id: 'similar', kind: 'similar', title: 'Similar', photos: list,
        subtitle: `${countLabel(list.length)} in ${groups.length} ${groups.length === 1 ? 'set' : 'sets'}`,
      }] : []);
    });
    await stage('Looking for duplicates', async (onStep) => {
      await findCopies(photos, live, onStep);
      const groups = await duplicates(photos, live);
      if (!live()) return;
      const list = groups.flat();
      put('duplicates', list.length ? [{
        id: 'duplicates', kind: 'duplicates', title: 'Duplicates', photos: list,
        subtitle: `${countLabel(list.length)} in ${groups.length} ${groups.length === 1 ? 'set' : 'sets'}`,
      }] : []);
    });
    await stage('Looking for trips', (onStep) => findLocations(photos, live, onStep));
    if (live()) putTrips(photos);
    await stage('Looking at what is in your photos', (onStep) => findLabels(photos, live, onStep), () => putSubjects(photos));
    if (live()) putSubjects(photos);
    await stage('Looking for people', (onStep) => findFaces(photos, live, onStep));
    await stage('Sorting people', async () => {
      const list = await sortPeople(photos, live);
      if (list && live()) putPeople(list);
    });
    if (live()) useAlbums.setState({ sorted: true });
    await stage('Getting your photos ready for sentence search', (onStep) => describe(photos, live, onStep), relabel);
    if (live()) relabel();
  };

  run().catch((e) => {
    console.warn('Albums could not be finished', e);
    // Another visit tries again.
    if (live()) current = undefined;
  }).finally(() => { if (live()) useAlbums.setState({ step: null, sorted: true }); });
}

/** Looks at the same photos once more, for example when the search model has arrived. */
export function buildAgain() {
  const photos = current;
  current = undefined;
  if (photos) buildAlbums(photos);
}

export const albumById = (albums: State['albums'], id: string) =>
  Object.values(albums).flat().find((a) => a.id === id);
