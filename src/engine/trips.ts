import { Asset } from 'expo-media-library';
import { PermissionsAndroid, Platform } from 'react-native';

import { scan, type Live } from '@/engine/scan';
import { MONTHS, storage, type PhotoAsset } from '@/lib/media';

type Point = { lat: number; lon: number };
type Day = Point & { at: number; photos: { a: PhotoAsset; p: Point }[] };
export type Trip = { key: string; title: string; year: string; km: number; photos: PhotoAsset[] };

const DAY = 86_400_000;
/** Days this close together were spent around the same place. */
const AROUND_KM = 40;
/** Further than this from home is a trip. */
const AWAY_KM = 60;
/** Home is where most days were spent in the half year before and after, so a move is followed. */
const HOME_DAYS = 180;
/** Fewer days with a location say too little about where home is. */
const ENOUGH_DAYS = 5;
/** Photos this many days apart no longer belong to one trip. */
const MAX_GAP_DAYS = 14;
const MIN_PHOTOS = 3;

const key = (id: string) => `gps1.${id}`;

/** Reads the location kept inside each photo. Nothing is sent anywhere and no names are looked up. */
export async function findLocations(photos: PhotoAsset[], live: Live, onStep?: () => void) {
  // Without this permission Android hides the location, which must not be remembered as "has none".
  if (Platform.OS === 'android' && !(await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_MEDIA_LOCATION))) return;
  const todo = photos.filter((a) => !storage.contains(key(a.id)));
  return scan(todo, 4, live, async (a) => {
    const place = await new Asset(a.id).getLocation();
    const real = place && (Math.abs(place.latitude) > 0.01 || Math.abs(place.longitude) > 0.01);
    storage.set(key(a.id), real ? `${place.latitude.toFixed(3)},${place.longitude.toFixed(3)}` : '');
  }, onStep);
}

function locationOf(id: string): Point | null {
  const text = storage.getString(key(id));
  if (!text) return null;
  const [lat, lon] = text.split(',').map(Number);
  return { lat, lon };
}

export function distanceKm(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Days with a location, oldest first, each placed at its middle photo. */
function daysOf(photos: PhotoAsset[]) {
  const byDay = new Map<number, Day['photos']>();
  for (const a of photos) {
    const p = locationOf(a.id);
    if (!p) continue;
    const at = new Date(a.year, a.month - 1, a.day).getTime();
    const list = byDay.get(at);
    if (list) list.push({ a, p });
    else byDay.set(at, [{ a, p }]);
  }
  return [...byDay].sort((a, b) => a[0] - b[0]).map(([at, list]): Day => {
    const middle = [...list].sort((a, b) => a.a.createdAt - b.a.createdAt)[Math.floor(list.length / 2)].p;
    return { at, photos: list, ...middle };
  });
}

/** The place with the most days around it near this time. */
function homeAt(days: Day[], at: number): Point {
  const near = days.filter((d) => Math.abs(d.at - at) <= HOME_DAYS * DAY);
  let best: { p: Point; n: number } = { p: near[0], n: 0 };
  const tried: Point[] = [];
  for (const d of near) {
    // One try for each neighbourhood keeps this quick for people who take photos every day.
    if (tried.some((p) => distanceKm(p, d) < AROUND_KM / 4)) continue;
    tried.push(d);
    const n = near.filter((o) => distanceKm(o, d) < AROUND_KM).length;
    if (n > best.n) best = { p: d, n };
  }
  return best.p;
}

function rangeTitle(from: Date, to: Date) {
  const day = (d: Date) => `${MONTHS[d.getMonth()][0]}${MONTHS[d.getMonth()].slice(1).toLowerCase()} ${d.getDate()}`;
  if (from.getTime() === to.getTime()) return day(from);
  return from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear() ? `${day(from)} – ${to.getDate()}` : `${day(from)} – ${day(to)}`;
}

/** Times away from home, newest first. Photos without a location are left out. */
export function trips(photos: PhotoAsset[]): Trip[] {
  const days = daysOf(photos);
  if (days.length < ENOUGH_DAYS) return [];
  const homes = new Map<number, Point>();
  const found: Trip[] = [];
  let run: { days: Day[]; photos: PhotoAsset[]; km: number; home: Point } | null = null;
  const end = (over: boolean) => {
    if (run && over && run.photos.length >= MIN_PHOTOS) {
      const from = new Date(run.days[0].at);
      const to = new Date(run.days[run.days.length - 1].at);
      found.push({
        key: String(run.days[0].at), title: rangeTitle(from, to), km: Math.round(run.km),
        year: from.getFullYear() === to.getFullYear() ? String(from.getFullYear()) : `${from.getFullYear()}–${to.getFullYear()}`,
        photos: [...run.photos].sort((a, b) => b.createdAt - a.createdAt),
      });
    }
    run = null;
  };
  for (const d of days) {
    // Home hardly moves within a month, so it is worked out once for each.
    const month = Math.floor(d.at / (30 * DAY));
    const home = homes.get(month) ?? homeAt(days, d.at);
    homes.set(month, home);
    const away = d.photos.filter(({ p }) => distanceKm(p, home) > AWAY_KM);
    if (run) {
      const last = run.days[run.days.length - 1];
      // Settling at a new place is a move, not a trip.
      const moved = distanceKm(home, run.home) > AWAY_KM;
      if (moved) end(false);
      else if ((d.at - last.at) / DAY > MAX_GAP_DAYS) end(distanceKm(d, last) > AWAY_KM);
    }
    if (away.length) {
      run ??= { days: [], photos: [], km: 0, home };
      run.days.push(d);
      run.photos.push(...away.map(({ a }) => a));
      run.km = Math.max(run.km, ...away.map(({ p }) => distanceKm(p, home)));
    }
    // Being home again ends the trip. One without a return yet is not shown.
    if (away.length < d.photos.length) end(true);
  }
  return found.reverse();
}
