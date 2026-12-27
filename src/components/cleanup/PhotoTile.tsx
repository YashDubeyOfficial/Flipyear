import { StyleSheet, Text, View } from 'react-native';

import { AssetImage } from '@/components/ui/AssetImage';
import { Icon } from '@/components/ui/Chrome';
import type { PhotoAsset } from '@/lib/media';
import { durationLabel } from '@/lib/similar';

/** Fits a photo into the wheel's card box without cropping ordinary shapes. */
export function tileSize(a: PhotoAsset, unit: number) {
  const ratio = Math.max(0.46, Math.min(1.8, a.width && a.height ? a.width / a.height : 0.75));
  const maxW = unit * 0.421;
  const maxH = unit * 0.562;
  return ratio > maxW / maxH ? { width: maxW, height: maxW / ratio } : { width: maxH * ratio, height: maxH };
}

export function PhotoTile({ asset, unit: u, starred, count }: {
  asset: PhotoAsset; unit: number; starred?: boolean; count?: number;
}) {
  const text = { fontSize: u * 0.029 };
  return (
    <View style={[StyleSheet.absoluteFill, styles.tile, { borderRadius: u * 0.035 }]}>
      <AssetImage asset={asset} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: u * 0.035 }]} />
      {starred ? (
        <View style={[styles.star, { width: u * 0.056, height: u * 0.056, top: u * 0.02, left: u * 0.02 }]}>
          <Icon name="star" size={u * 0.033} color="#FFD60A" />
        </View>
      ) : null}
      {count ? (
        <View style={styles.badge}>
          <Icon name="stack" size={u * 0.032} />
          <Text allowFontScaling={false} style={[styles.badgeText, text]}>{count}</Text>
        </View>
      ) : asset.mediaType === 'video' ? (
        <View style={styles.badge}>
          <Icon name="play" size={u * 0.024} />
          <Text allowFontScaling={false} style={[styles.badgeText, text]}>{durationLabel(asset.durationSec)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden', backgroundColor: '#1C1C1E' },
  // Keeps dark photos apart from the dark background.
  rim: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(140,140,150,0.45)' },
  star: {
    position: 'absolute', borderRadius: 99, backgroundColor: 'rgba(20,50,70,0.62)',
    alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(40,36,34,0.72)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 4,
  },
  badgeText: { color: '#FFFFFF', fontWeight: '600' },
});
