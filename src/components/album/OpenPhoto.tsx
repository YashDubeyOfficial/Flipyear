import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { FullPhoto } from '@/components/album/FullPhoto';
import { captionOf, titleOf } from '@/components/album/caption';
import type { Stage } from '@/hooks/useStage';
import type { PhotoAsset } from '@/lib/media';

/** Centre relative to the middle of the screen, and size. */
export type Rect = { x: number; y: number; w: number; h: number };

export const RADIUS = 6;
const OPEN_MS = 950;
const WORDS = { duration: 500, easing: Easing.bezier(0.4, 0, 0.2, 1) };

export function easeInOutExpo(t: number) {
  'worklet';
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2;
}

/** A photo growing from its tile to the full screen and back, as in 21st.dev's "Infinite Gallery". */
export function OpenPhoto({ asset, from, stage, openness, onClosed }: {
  asset: PhotoAsset; from: Rect; stage: Stage;
  /** 0 closed, 1 open; runs at a steady pace and is eased where it is used. */
  openness: SharedValue<number>;
  onClosed: () => void;
}) {
  const { width, height, edge } = stage;
  const [loaded, setLoaded] = useState(false);
  const [closing, setClosing] = useState(false);
  const [settled, setSettled] = useState(false);

  // A photo shaped nearly like the screen fills it; others are shown whole.
  const ratio = asset.width && asset.height ? asset.width / asset.height : 0.8;
  const view = width / height;
  const [tw, th] = Math.min(ratio / view, view / ratio) > 0.85 ? [width, height]
    : ratio > view ? [width, width / ratio] : [height * ratio, height];

  // Starts once the full photo is there, so the tile never blinks, but never waits long.
  useEffect(() => {
    const late = setTimeout(() => setLoaded(true), 500);
    return () => clearTimeout(late);
  }, []);
  const words = useSharedValue(0);
  useEffect(() => {
    if (!loaded) return;
    openness.set(withTiming(1, { duration: OPEN_MS, easing: Easing.linear }, (done) => {
      if (done) scheduleOnRN(setSettled, true);
    }));
    words.set(withDelay(500, withTiming(1, WORDS)));
  }, [loaded, openness, words]);

  const close = () => {
    if (closing) return;
    setClosing(true);
    setSettled(false);
    words.set(withTiming(0, WORDS));
    openness.set(withTiming(0, { duration: Math.max(1, openness.get() * OPEN_MS), easing: Easing.linear }, (done) => {
      if (done) scheduleOnRN(onClosed);
    }));
  };

  const photoStyle = useAnimatedStyle(() => {
    const t = easeInOutExpo(openness.get());
    const w = from.w + (tw - from.w) * t;
    const h = from.h + (th - from.h) * t;
    return {
      width: w, height: h, borderRadius: RADIUS * (1 - t),
      left: width / 2 + from.x * (1 - t) - w / 2,
      top: height / 2 + from.y * (1 - t) - h / 2,
    };
  });
  const backdrop = useAnimatedStyle(() => ({ opacity: easeInOutExpo(openness.get()) }));
  const wordsStyle = useAnimatedStyle(() => ({ opacity: words.get() }));

  return (
    <Pressable accessibilityLabel="Close photo" style={StyleSheet.absoluteFill} onPress={close}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
      <Animated.View style={[styles.photo, photoStyle]}>
        <FullPhoto asset={asset} settled={settled} onLoad={() => setLoaded(true)} />
      </Animated.View>
      <Animated.View style={[styles.words, { left: edge.left, right: edge.right, bottom: edge.bottom }, wordsStyle]}>
        <View style={{ flex: 1 }}>
          <Text allowFontScaling={false} style={styles.title}>{titleOf(asset)}</Text>
          <Text style={styles.caption}>{captionOf(asset)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={close}
          style={({ pressed }) => [styles.close, pressed && { backgroundColor: '#FFFFFF' }]}>
          {({ pressed }) => <Text style={{ color: pressed ? '#000000' : '#FFFFFF', fontSize: 14 }}>Close</Text>}
        </Pressable>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: '#000000' },
  photo: { position: 'absolute', overflow: 'hidden' },
  words: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-end', gap: 24 },
  title: {
    color: '#FFFFFF', fontSize: 48, lineHeight: 46, fontWeight: '500', letterSpacing: -1.2,
    textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 12,
  },
  caption: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 12 },
  close: { borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', paddingHorizontal: 20, paddingVertical: 10 },
});
