import { StyleSheet, Text, View } from 'react-native';

import { AssetImage } from '@/components/ui/AssetImage';
import type { PhotoAsset, YearGroup } from '@/lib/media';

/** Closed year book: tilted photo cover with two more photos of the year showing behind it. */
export const yearCardSize = (unit: number) => ({ width: unit * 0.455, height: unit * 0.545 });

export function YearCard({ group: { year, cover: photo, pages }, unit: u }: { group: YearGroup; unit: number }) {
  const { height } = yearCardSize(u);
  const cover = u * 0.354;
  const corners = { borderTopRightRadius: u * 0.075, borderBottomRightRadius: u * 0.075 };
  // A year with few photos repeats its cover, so every book is equally thick.
  const sheet = (asset: PhotoAsset, w: number, h: number, shade: number) => (
    <View style={[styles.sheet, { width: w, height: h, top: (height - h) / 2 }, corners]}>
      <View style={[StyleSheet.absoluteFill, styles.print, corners]}>
        <AssetImage asset={asset} labelSize={0} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0,${shade})` }]} />
      </View>
    </View>
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      {sheet(pages[1] ?? photo, u * 0.455, u * 0.482, 0.34)}
      {sheet(pages[0] ?? photo, u * 0.41, u * 0.51, 0.14)}
      {/* Twice as wide as the cover, so the turn happens around the spine. */}
      <View
        style={{
          position: 'absolute', left: -cover, top: (height - u * 0.508) / 2, width: cover * 2, height: u * 0.508,
          transform: [{ perspective: u * 1.2 }, { rotateY: '-12.5deg' }],
        }}>
        <View
          style={[
            styles.cover,
            { left: cover, width: cover, borderTopRightRadius: u * 0.075, borderBottomRightRadius: u * 0.075 },
          ]}>
          <AssetImage asset={photo} />
          <View style={[StyleSheet.absoluteFill, styles.sheen]} />
          <Text allowFontScaling={false} style={[styles.year, { fontSize: u * 0.128, top: u * 0.02 }]}>
            {year}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, boxShadow: '1px 0px 6px rgba(0,0,0,0.4)' },
  print: { overflow: 'hidden', backgroundColor: '#2C2C2E' },
  cover: {
    position: 'absolute', top: 0, bottom: 0, overflow: 'hidden', backgroundColor: '#2C2C2E',
  },
  sheen: {
    backgroundImage:
      'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.08) 5%, rgba(0,0,0,0) 12%, rgba(0,0,0,0) 100%)',
  },
  year: {
    position: 'absolute', left: 0, right: 0, textAlign: 'center', fontWeight: '700',
    color: 'rgba(255,255,255,0.82)', includeFontPadding: false,
    textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 },
  },
});
