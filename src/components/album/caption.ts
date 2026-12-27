import { MONTH_NAMES, type PhotoAsset } from '@/lib/media';
import { durationLabel } from '@/lib/similar';

export const titleOf = (a: PhotoAsset) => `${MONTH_NAMES[a.month - 1]} ${a.day}`;
export function captionOf(a: PhotoAsset) {
  const kind = a.isScreenshot ? 'Screenshot'
    : a.isScreenRecording ? 'Screen recording'
      : a.mediaType === 'video' ? `Video ${durationLabel(a.durationSec)}` : null;
  return [a.year, kind].filter(Boolean).join(' · ');
}
