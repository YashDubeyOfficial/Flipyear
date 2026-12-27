import { StyleSheet, Text, View } from 'react-native';

import { AssetImage } from '@/components/ui/AssetImage';
import type { PhotoAsset } from '@/lib/media';
import { display, yearColor } from '@/theme/palette';

/** Closed year book: tilted photo cover over a coloured sheet and a white sheet. */
export const yearCardSize = (unit: number) => ({ width: unit * 0.455, height: unit * 0.545 });

export function YearCard({ year, photo, unit: u }: { year: number; photo: PhotoAsset; unit: number }) {
  const { height } = yearCardSize(u);
  const cover = u * 0.354;
  const sheet = (w: number, h: number, color: string) => (
    <View
      style={[
        styles.sheet,
        { width: w, height: h, top: (height - h) / 2, backgroundColor: color },
        { borderTopRightRadius: u * 0.075, borderBottomRightRadius: u * 0.075 },
      ]}
    />
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      {sheet(u * 0.455, u * 0.49, '#FFFFFF')}
      {sheet(u * 0.412, u * 0.512, yearColor(year))}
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
  sheet: { position: 'absolute', left: 0, boxShadow: '1px 0px 3px rgba(0,0,0,0.35)' },
  cover: {
    position: 'absolute', top: 0, bottom: 0, overflow: 'hidden', backgroundColor: '#2C2C2E',
  },
  sheen: {
    backgroundImage:
      'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.08) 5%, rgba(0,0,0,0) 12%, rgba(0,0,0,0) 100%)',
  },
  year: {
    position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: display,
    color: 'rgba(255,255,255,0.82)', includeFontPadding: false,
    textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 },
  },
});
