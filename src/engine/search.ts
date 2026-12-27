import type { Album } from '@/engine/albums';
import { labelsOf } from '@/engine/labels';
import { searchSentence } from '@/engine/sentences';
import { TOPICS } from '@/engine/topics';
import { MONTH_NAMES, type PhotoAsset } from '@/lib/media';

type Test = (a: PhotoAsset, labels: () => string[]) => boolean;

const KINDS: [string[], (a: PhotoAsset) => boolean][] = [
  [['screenshot', 'screenshots'], (a) => a.isScreenshot],
  [['video', 'videos'], (a) => a.mediaType === 'video'],
  [['recording', 'recordings'], (a) => a.isScreenRecording],
  [['live'], (a) => a.isLive],
  [['favorite', 'favorites', 'favourite', 'favourites'], (a) => a.isFavorite],
];
/** Words that say nothing about the photo itself. */
const FILLER = new Set(['a', 'an', 'the', 'my', 'of', 'in', 'on', 'at', 'with', 'and', 'from', 'photo', 'photos', 'picture', 'pictures', 'pic', 'pics', 'image', 'images']);

const singular = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

function testFor(word: string): Test {
  // A year, also while it is being typed, or a day of the month.
  if (/^\d+$/.test(word)) return word.length > 2 ? (a) => String(a.year).startsWith(word) : (a) => a.day === Number(word);
  const kind = KINDS.find(([names]) => names.includes(word));
  if (kind) return kind[1];
  const one = singular(word);
  const topics = TOPICS.filter((t) => t.words.some((w) => w === word || w === one) || t.name.toLowerCase().split(' ').includes(word));
  const wanted = new Set(topics.flatMap((t) => t.labels));
  const starts = (text: string) => text.split(' ').some((part) => part === one || (one.length > 2 && part.startsWith(one)));
  const month = monthOf(word);
  return (a, labels) => (month > 0 && a.month === month) || labels().some((l) => wanted.has(l) || starts(l));
}

/** Photos that fit every word, for example "dog 2025" or "december 22". */
export function search(text: string, photos: PhotoAsset[]): PhotoAsset[] {
  const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !FILLER.has(w));
  if (!words.length) return [];
  const tests = words.map(testFor);
  return photos.filter((a) => {
    let read: string[] | undefined;
    const labels = () => (read ??= labelsOf(a.id));
    return tests.every((t) => t(a, labels));
  });
}

/** The month a word stands for, 1 to 12, or 0. "Mar" counts, "ma" does not. */
const monthOf = (word: string) => (word.length > 2 ? MONTH_NAMES.findIndex((m) => m.toLowerCase().startsWith(word)) + 1 : 0);

/**
 * Takes the date and kind words out of a sentence: "dog on a beach in december 2025" becomes a
 * test for December 2025 and the text "dog on a beach".
 */
function splitSentence(text: string) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const tests: Test[] = [];
  const rest = words.filter((w, i) => {
    const bare = w.replace(/[^\p{L}\p{N}]/gu, '');
    const nextTo = [words[i - 1], words[i + 1]].some((n) => n && monthOf(n.replace(/[^\p{L}]/gu, '')));
    const dated = /^(19|20)\d\d$/.test(bare) || monthOf(bare) > 0 || (/^\d{1,2}$/.test(bare) && nextTo);
    if (!dated && !KINDS.some(([names]) => names.includes(bare))) return true;
    tests.push(testFor(bare));
    return false;
  });
  // "In" and "from" are left over where the date was.
  while (rest.length && ['in', 'on', 'from', 'of', 'at'].includes(rest[rest.length - 1])) rest.pop();
  return { tests, rest: rest.some((w) => !FILLER.has(w)) ? rest.join(' ') : '' };
}

/** What the last searches found, so opening a result shows the same photos. */
const found = new Map<string, PhotoAsset[]>();
export const foundFor = (text: string) => found.get(text);

/** Photos that fit the sentence as a whole, best first, then photos that fit every single word. */
export async function searchWithSentence(text: string, photos: PhotoAsset[]): Promise<PhotoAsset[]> {
  const { tests, rest } = splitSentence(text);
  const plain = search(text, photos);
  const fits = await searchSentence(rest, photos, (a) => tests.every((t) => t(a, () => [])));
  const seen = new Set(fits.map((a) => a.id));
  const all = [...fits, ...plain.filter((a) => !seen.has(a.id))];
  if (found.size > 20) found.clear();
  found.set(text, all);
  return all;
}

/** Albums whose own name fits, for example a trip by its month. */
export const searchAlbums = (text: string, albums: Album[]) => {
  const q = text.trim().toLowerCase();
  return q.length < 2 ? [] : albums.filter((a) => `${a.title} ${a.subtitle}`.toLowerCase().split(' ').some((w) => w.startsWith(q)) || a.title.toLowerCase().startsWith(q));
};
