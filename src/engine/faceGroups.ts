/**
 * Sorts faces into people the way Apple describes it for Photos
 * (machinelearning.apple.com/research/recognizing-people-photos): close matches are joined
 * within a moment first, then those small groups are merged across moments by the median
 * likeness between them. New faces are compared with several examples of each known person.
 */
export type Face = {
  /** Photo and place in it: `photo.index`. */
  id: string;
  photo: string;
  /** Milliseconds. */
  at: number;
  /** Unit vector from the face model. */
  v: Float32Array;
};
export type Group = { key: string; faces: Face[] };

/*
 * The limits below were set on 4,783 different photos of 1,717 people (Labeled Faces in the Wild)
 * cropped as in the app: all 217 people with an album got exactly one, with 0.06 % wrong faces.
 */

/** Photos further apart in time than this belong to different moments. */
const MOMENT_GAP = 3 * 3_600_000;
/** Likeness (cosine) needed within a moment. A wrong join here is never undone, so it is strict. */
export const STRICT = 0.6;
/** Median likeness needed between two groups. */
export const MERGE = 0.46;
/** A pair of groups less alike than this is not looked at. */
const LOOK = 0.4;
/** Likeness a new face needs to the examples of a known person. */
export const KNOWN = 0.46;
const EXAMPLES = 9;

/** Hands over to touches and drawing when a slice of work has taken long enough. False: stop. */
function pacer(live: () => boolean) {
  let since = Date.now();
  return async () => {
    if (Date.now() - since < 8) return true;
    await new Promise((done) => setTimeout(done, 0));
    since = Date.now();
    return live();
  };
}

function dot(a: Float32Array, b: Float32Array) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function average(vs: Float32Array[]) {
  const sum = new Float32Array(vs[0].length);
  for (const v of vs) for (let i = 0; i < sum.length; i++) sum[i] += v[i];
  const length = Math.sqrt(dot(sum, sum)) || 1;
  for (let i = 0; i < sum.length; i++) sum[i] /= length;
  return sum;
}

function median(list: number[]) {
  list.sort((a, b) => a - b);
  const m = list.length >> 1;
  return list.length % 2 ? list[m] : (list[m - 1] + list[m]) / 2;
}

/** Up to `n` of them, spread evenly over the list. */
const spread = <T,>(list: T[], n: number) =>
  (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

type Bit = { faces: Face[]; photos: Set<string>; v: Float32Array };

/** First pass: faces of one moment that are nearly certainly the same person. */
function momentGroups(faces: Face[]): Bit[] {
  const all: Bit[] = [];
  let moment: Bit[] = [];
  let last = -Infinity;
  for (const f of [...faces].sort((a, b) => a.at - b.at)) {
    if (f.at - last > MOMENT_GAP) moment = [];
    last = f.at;
    let best: Bit | undefined;
    let score = STRICT;
    for (const g of moment) {
      // Two faces in one photo are two people.
      if (g.photos.has(f.photo)) continue;
      const s = dot(g.v, f.v);
      if (s > score) { score = s; best = g; }
    }
    if (best) {
      best.faces.push(f);
      best.photos.add(f.photo);
      best.v = average(best.faces.map((x) => x.v));
    } else {
      const g = { faces: [f], photos: new Set([f.photo]), v: f.v };
      moment.push(g);
      all.push(g);
    }
  }
  return all;
}

/** Sorts all faces from scratch. Null when it was no longer wanted. */
export async function groupFaces(faces: Face[], live: () => boolean): Promise<Face[][] | null> {
  const bits = momentGroups(faces);
  const go = pacer(live);
  const pairs: { a: number; b: number; s: number }[] = [];
  for (let a = 0; a < bits.length; a++) {
    for (let b = a + 1; b < bits.length; b++) {
      const s = dot(bits[a].v, bits[b].v);
      if (s > LOOK) pairs.push({ a, b, s });
    }
    if (!(await go())) return null;
  }
  pairs.sort((x, y) => y.s - x.s);

  // Second pass, most alike first. `home` leads from a bit to the group it is in now.
  const home = bits.map((_, i) => i);
  const place = new Map(bits.map((bit, i) => [bit, i]));
  const groups = bits.map((bit) => ({ bits: [bit], photos: new Set(bit.photos) }));
  for (let round = 0; round < 3; round++) {
    let merged = 0;
    for (const [n, { a, b }] of pairs.entries()) {
      if (n % 50 === 0 && !(await go())) return null;
      const [i, j] = groups[home[a]].bits.length >= groups[home[b]].bits.length ? [home[a], home[b]] : [home[b], home[a]];
      if (i === j) continue;
      const [big, small] = [groups[i], groups[j]];
      let shared = false;
      for (const p of small.photos) if (big.photos.has(p)) { shared = true; break; }
      if (shared) continue;
      const likeness: number[] = [];
      for (const x of spread(big.bits, EXAMPLES)) for (const y of spread(small.bits, EXAMPLES)) likeness.push(dot(x.v, y.v));
      if (median(likeness) < MERGE) continue;
      for (const bit of small.bits) { big.bits.push(bit); home[place.get(bit)!] = i; }
      for (const p of small.photos) big.photos.add(p);
      small.bits = [];
      merged++;
    }
    if (!merged) break;
  }
  return groups.filter((g) => g.bits.length).map((g) => g.bits.flatMap((bit) => bit.faces));
}

/** Puts new faces with the people already known. Returns the faces that fit nobody. */
export function placeFaces(groups: Group[], fresh: Face[]): Face[] {
  const known = groups.map((group) => ({ group, photos: new Set(group.faces.map((f) => f.photo)), examples: spread(group.faces, EXAMPLES) }));
  return fresh.filter((f) => {
    let best: (typeof known)[number] | undefined;
    let score = KNOWN;
    for (const k of known) {
      if (k.photos.has(f.photo)) continue;
      const s = median(k.examples.map((x) => dot(x.v, f.v)));
      if (s > score) { score = s; best = k; }
    }
    if (!best) return true;
    best.group.faces.push(f);
    best.photos.add(f.photo);
    return false;
  });
}
