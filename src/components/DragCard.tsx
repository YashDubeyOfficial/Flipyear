import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { formatBytes, type PhotoAsset } from '@/lib/media';
import { colors } from '@/lib/theme';

const THRESHOLD = 110;

/** Cleanup card: drag right to set aside for deletion (spec C3/O4). */
export function DragCard({
  asset,
  width,
  onSetAside,
}: {
  asset: PhotoAsset;
  width: number;
  onSetAside: (asset: PhotoAsset) => void;
}) {
  const dx = useSharedValue(0);
  const crossed = useSharedValue(false);

  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14]).failOffsetY([-18, 18])
    .onUpdate((e) => {
      dx.value = Math.max(0, e.translationX);
      const now = dx.value > THRESHOLD;
      if (now !== crossed.value) {
        crossed.value = now;
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      }
    })
    .onEnd((e) => {
      if (dx.value > THRESHOLD || e.velocityX > 900) {
        dx.value = withTiming(width * 1.4, { duration: 240 }, (done) => {
          if (done) runOnJS(onSetAside)(asset);
        });
      } else {
        dx.value = withSpring(0, { damping: 16, stiffness: 220 });
      }
      crossed.value = false;
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx.value },
      { rotateZ: `${(dx.value / width) * 14}deg` },
    ],
  }));
  const redStyle = useAnimatedStyle(() => ({
    opacity: Math.min(0.55, dx.value / (THRESHOLD * 2)),
  }));
  const trashStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, dx.value / THRESHOLD),
    transform: [{ scale: 0.7 + Math.min(0.5, dx.value / (THRESHOLD * 2)) }],
  }));

  const label = asset.isScreenshot
    ? 'Screenshot'
    : asset.isScreenRecording
      ? 'Recording'
      : asset.isFavorite
        ? 'Favorite'
        : asset.mediaType === 'video'
          ? `Video ${Math.round(asset.durationSec)}s`
          : null;

  return (
    <View style={{ width }}>
      <Animated.View style={[styles.trash, trashStyle]}>
        <Text style={styles.trashText}>🗑</Text>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, { width, height: width * 1.45 }, cardStyle]}>
          <Image source={{ uri: asset.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <Animated.View style={[StyleSheet.absoluteFill, styles.red, redStyle]} />
          <View style={styles.meta}>
            <Text style={styles.date}>
              {asset.month}.{String(asset.day).padStart(2, '0')}
            </Text>
            <Text style={styles.size}>{formatBytes(asset.estBytes)}</Text>
            {label ? (
              <View style={styles.label}>
                <Text style={styles.labelText}>{label}</Text>
              </View>
            ) : null}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, overflow: 'hidden', backgroundColor: colors.panel },
  red: { backgroundColor: colors.red },
  trash: {
    position: 'absolute',
    right: -6,
    top: '42%',
    zIndex: 2,
    backgroundColor: 'rgba(255,59,48,0.25)',
    borderRadius: 999,
    padding: 12,
  },
  trashText: { fontSize: 22 },
  meta: { position: 'absolute', left: 14, bottom: 14, gap: 2 },
  date: { color: colors.text, fontSize: 26, fontWeight: '800' },
  size: { color: colors.muted, fontSize: 13 },
  label: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 4,
  },
  labelText: { color: '#FFD60A', fontSize: 11, fontWeight: '700' },
});
