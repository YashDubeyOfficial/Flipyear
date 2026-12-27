import { scan, type Live } from '@/engine/scan';
import { TOPICS, type Topic } from '@/engine/topics';
import { storage, type PhotoAsset } from '@/lib/media';
import PhotoEngine from '@/modules/photo-engine';

const key = (id: string) => `label1.${id}`;

/** Label names in the form both phones share: "Hot dog" and "hot_dog" become "hot dog". */
const plain = (name: string) => name.toLowerCase().replace(/_/g, ' ');

export const labelsOf = (id: string) => storage.getString(key(id))?.split('|').filter(Boolean) ?? [];

/** Asks the phone's own image recognition what is in each photo not looked at before. */
export function findLabels(photos: PhotoAsset[], live: Live, onStep?: () => void) {
  if (!PhotoEngine) return Promise.resolve();
  const engine = PhotoEngine;
  const todo = photos.filter((a) => !storage.contains(key(a.id)));
  return scan(todo, 2, live, async (a) => {
    const labels = await engine.labelAsync(a.id);
    storage.set(key(a.id), labels.map((l) => plain(l.name)).join('|'));
  }, onStep);
}

const topicOf = new Map<string, Topic[]>();
for (const topic of TOPICS) for (const label of topic.labels) topicOf.set(label, [...(topicOf.get(label) ?? []), topic]);

/** Photos by subject, largest subject first. */
export function subjects(photos: PhotoAsset[], atLeast: number) {
  const found = new Map<Topic, PhotoAsset[]>();
  for (const a of photos) {
    const topics = new Set(labelsOf(a.id).flatMap((l) => topicOf.get(l) ?? []));
    for (const t of topics) {
      const list = found.get(t);
      if (list) list.push(a);
      else found.set(t, [a]);
    }
  }
  return [...found].filter(([, list]) => list.length >= atLeast).sort((a, b) => b[1].length - a[1].length)
    .map(([topic, list]) => ({ topic, photos: list }));
}
