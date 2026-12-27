import type { PhotoAsset } from '@/lib/media';

/** `false` once the work is no longer wanted. */
export type Live = () => boolean;

const breathe = () => new Promise((done) => setTimeout(done, 0));

/**
 * Runs `work` over photos a few at a time. A photo that fails, for example one that is only
 * in iCloud, is passed over; it gets another try the next time.
 */
export async function scan(photos: PhotoAsset[], workers: number, live: Live, work: (a: PhotoAsset) => Promise<void>, onStep?: () => void) {
  let next = 0;
  let failed = 0;
  const run = async () => {
    while (next < photos.length && live()) {
      await work(photos[next++]).catch((e) => {
        if (++failed === 1) console.warn('A photo was passed over:', e);
      });
      onStep?.();
      // Lets touches and drawing go first.
      if (next % 8 === 0) await breathe();
    }
  };
  await Promise.all(Array.from({ length: workers }, run));
}
