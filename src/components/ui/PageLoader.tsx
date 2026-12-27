import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AssetImage } from '@/components/ui/AssetImage';
import type { PhotoAsset } from '@/lib/media';
import { useTheme } from '@/theme/themes';

const SIDE = 168;
const HOLD_MS = 460;
const TURN_MS = 560;
/** The icon's coloured pages, the last one first. */
const BACK = [{ color: '#4FA287', turn: 10.5 }, { color: '#E58A5B', turn: 7 }, { color: '#A17FBF', turn: 3.5 }];

/** One photo page. Pages are counted on, and the one whose turn it is flips up over the rings. */
function Sheet({ asset, at, clock }: { asset?: PhotoAsset; at: number; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const turned = Math.min(1, Math.max(0, clock.get() - at));
    return {
      opacity: Math.min(1, (1 - turned) * 4),
      transform: [{ perspective: 760 }, { rotateX: `${turned * 112}deg` }],
    };
  });
  return (
    <Animated.View style={[styles.page, styles.sheet, style]}>
      {asset ? <View style={styles.photo}><AssetImage asset={asset} labelSize={12} /></View> : null}
    </Animated.View>
  );
}

/** The app icon as a loading picture: a small calendar that leafs through the photos being loaded. */
export function PageLoader({ photos, title, note, progress, children }: {
  photos: PhotoAsset[]; title: string; note?: string;
  /** 0..1 where it is known. */
  progress?: number;
  /** A button under the text. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const clock = useSharedValue(0);
  const shown = useMemo(() => {
    const good = photos.filter((p) => p.mediaType === 'image' && !p.isScreenshot).slice(0, 12);
    return good.length ? good : photos.slice(0, 12);
  }, [photos]);

  useEffect(() => {
    if (still) return;
    clock.set(withDelay(HOLD_MS, withTiming(at + 1, { duration: TURN_MS, easing: Easing.inOut(Easing.quad) }, (done) => {
      if (done) scheduleOnRN(setAt, at + 1);
    })));
  }, [at, clock, still]);

  return (
    <Animated.View
      accessible={!children}
      accessibilityLabel={note ? `${title}. ${note}` : title}
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(260)}
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: c.bg }]}>
      <View style={styles.art}>
        {BACK.map(({ color, turn }) => (
          <View
            key={turn}
            style={[styles.page, { backgroundColor: color, transform: [{ translateX: turn * 1.3 }, { translateY: turn * 0.5 }, { rotateZ: `${-turn}deg` }] }]}
          />
        ))}
        {/* The page at the back is already loading its photo. */}
        {[at + 2, at + 1, at].map((i) => (
          <Sheet key={i} at={i} clock={clock} asset={shown.length ? shown[i % shown.length] : undefined} />
        ))}
        {[0.24, 0.7].map((x) => (
          <View key={x} style={[styles.ring, { left: SIDE * x }]} />
        ))}
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{title}</Text>
      {note ? <Text style={[styles.note, { color: c.muted }]}>{note}</Text> : null}
      {progress === undefined ? (still ? <ActivityIndicator color={c.muted} style={styles.busy} /> : null) : (
        <View style={[styles.track, { backgroundColor: c.faint }]}>
          <View style={[styles.done, { backgroundColor: c.text, width: `${Math.round(Math.min(1, progress) * 100)}%` }]} />
        </View>
      )}
      {children ? <View style={styles.action}>{children}</View> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  art: { width: SIDE, height: SIDE, marginBottom: 44 },
  page: { position: 'absolute', left: 0, top: 0, width: SIDE, height: SIDE, borderRadius: SIDE * 0.215, borderCurve: 'continuous' },
  sheet: { padding: 7, backgroundColor: '#FFFFFF', transformOrigin: 'top', boxShadow: '1px 2px 8px rgba(0,0,0,0.3)' },
  photo: { flex: 1, overflow: 'hidden', borderRadius: SIDE * 0.18, borderCurve: 'continuous', backgroundColor: '#D9D9DE' },
  ring: {
    position: 'absolute', top: -16, width: 10, height: 34, borderRadius: 5, boxShadow: '0px 1px 4px rgba(0,0,0,0.45)',
    backgroundImage: 'linear-gradient(90deg, #FFFFFF 0%, #C4C4CC 100%)',
  },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 320 },
  busy: { marginTop: 20 },
  track: { width: 180, height: 4, borderRadius: 2, overflow: 'hidden', marginTop: 22 },
  done: { height: 4, borderRadius: 2 },
  action: { marginTop: 28 },
});
