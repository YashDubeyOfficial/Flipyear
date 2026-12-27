import { StyleSheet, View } from 'react-native';

import { AssetImage } from '@/components/ui/AssetImage';
import type { Album } from '@/engine/albums';

/** An album's first photo; for a person, their face in it. */
export function AlbumCover({ album, side }: { album: Album; side: number }) {
  const asset = album.photos[0];
  const { spot } = album;
  if (!spot || !asset.width || !asset.height) {
    return <View style={[styles.box, { width: side, height: side, borderRadius: 18 }]}><AssetImage asset={asset} /></View>;
  }
  // The face takes up two thirds of the circle.
  const long = Math.max(side, (side * 0.66) / spot.size);
  const ratio = asset.width / asset.height;
  const grow = Math.max(1, side / (long * Math.min(ratio, 1 / ratio)));
  const w = (ratio >= 1 ? long : long * ratio) * grow;
  const h = (ratio >= 1 ? long / ratio : long) * grow;
  const place = (middle: number, size: number) => Math.min(0, Math.max(side - size, side / 2 - middle * size));
  return (
    <View style={[styles.box, { width: side, height: side, borderRadius: side / 2 }]}>
      <View style={{ position: 'absolute', width: w, height: h, left: place(spot.x, w), top: place(spot.y, h) }}>
        <AssetImage asset={asset} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden', backgroundColor: '#2C2C2E' } });
