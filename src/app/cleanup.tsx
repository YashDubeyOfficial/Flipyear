import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtractorWheel } from '@/components/ProtractorWheel';
import {
  MONTH_NAMES, deleteAssets, formatBytes, sumBytes, useLibrary, type PhotoAsset,
} from '@/lib/media';
import { hp, wp } from '@/lib/responsive';
import { useSettings } from '@/lib/settings';
import { colors, serif } from '@/lib/theme';

type SortMode = 'date' | 'size' | 'suggested' | 'favorites';
const SORTS: { key: SortMode; label: string }[] = [
  { key: 'date', label: 'By Date' },
  { key: 'size', label: 'By Size' },
  { key: 'suggested', label: 'Suggested' },
  { key: 'favorites', label: 'Favorites' },
];

function assetLabel(a: PhotoAsset): string | null {
  if (a.isScreenshot) return 'Screenshot';
  if (a.isScreenRecording) return 'Recording';
  if (a.isFavorite) return 'Cover';
  return null;
}

/** Selected card: drag right to set aside, exactly like the video. */
function DraggableCard({
  asset, width, tinder, onSetAside, onKeep,
}: {
  asset: PhotoAsset; width: number; tinder: boolean;
  onSetAside: (a: PhotoAsset) => void; onKeep: (a: PhotoAsset) => void;
}) {
  const dx = useSharedValue(0);
  const crossed = useSharedValue(false);
  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-18, 18])
    .onUpdate((e) => {
      dx.value = tinder ? e.translationX : Math.max(0, e.translationX);
      const now = dx.value > 100;
      if (now !== crossed.value) {
        crossed.value = now;
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      }
    })
    .onEnd((e) => {
      if (tinder && (dx.value < -100 || e.velocityX < -900)) {
        dx.value = withTiming(-width * 1.5, { duration: 230 }, (done) => {
          if (done) runOnJS(onKeep)(asset);
        });
      } else if (dx.value > 100 || e.velocityX > 900) {
        dx.value = withTiming(width * 1.5, { duration: 230 }, (done) => {
          if (done) runOnJS(onSetAside)(asset);
        });
      } else {
        dx.value = withSpring(0, { damping: 18, stiffness: 240 });
      }
      crossed.value = false;
    });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: dx.value }, { rotateZ: `${(dx.value / width) * 10}deg` }],
  }));
  const redStyle = useAnimatedStyle(() => ({ opacity: Math.min(0.5, Math.max(0, dx.value) / 220) }));
  const greenStyle = useAnimatedStyle(() => ({ opacity: Math.min(0.5, Math.max(0, -dx.value) / 220) }));
  const acceptStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, dx.value) / 90) }));
  const rejectStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, -dx.value) / 90) }));
  const label = assetLabel(asset);
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, style]}>
        <Image source={{ uri: asset.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Animated.View style={[StyleSheet.absoluteFill, styles.red, redStyle]} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.green, greenStyle]} />
        {tinder ? (
          <>
            <Animated.Text style={[styles.swipeTag, styles.acceptTag, acceptStyle]}>DELETE</Animated.Text>
            <Animated.Text style={[styles.swipeTag, styles.rejectTag, rejectStyle]}>KEEP</Animated.Text>
          </>
        ) : null}
        {label ? (
          <View style={[styles.label, label === 'Cover' && styles.labelCover]}>
            <Text style={[styles.labelText, label === 'Cover' && { color: '#000' }]}>{label}</Text>
          </View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

function PlainCard({ asset }: { asset: PhotoAsset }) {
  const label = assetLabel(asset);
  return (
    <View style={styles.card}>
      <Image source={{ uri: asset.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
      {label ? (
        <View style={[styles.label, label === 'Cover' && styles.labelCover]}>
          <Text style={[styles.labelText, label === 'Cover' && { color: '#000' }]}>{label}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Cleanup — protractor wheel: date + size inner ring, photos outer ring. */
export default function Cleanup() {
  const params = useLocalSearchParams<{ year: string; month: string; day?: string }>();
  const year = Number(params.year);
  const month = Number(params.month);
  const { years, removeAssets } = useLibrary();
  const { width } = useWindowDimensions();
  const [sort, setSort] = useState<SortMode>('suggested');
  const [sortOpen, setSortOpen] = useState(false);
  const [setAside, setSetAside] = useState<PhotoAsset[]>([]);
  const [kept, setKept] = useState<PhotoAsset[]>([]);
  const tinderDelete = useSettings((st) => st.tinderDelete);
  const [selected, setSelected] = useState(0);
  const [done, setDone] = useState<{ count: number; bytes: number } | null>(null);

  const monthAssets = useMemo(
    () => years.find((y) => y.year === year)?.months.get(month) ?? [],
    [years, year, month],
  );
  const queue = useMemo(() => {
    const remaining = monthAssets.filter((a) => !setAside.some((s) => s.id === a.id) && !kept.some((s) => s.id === a.id));
    switch (sort) {
      case 'size': return [...remaining].sort((a, b) => b.estBytes - a.estBytes);
      case 'favorites': return [...remaining].sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
      case 'suggested':
        return [...remaining].sort(
          (a, b) =>
            Number(b.isScreenshot || b.isScreenRecording) - Number(a.isScreenshot || a.isScreenRecording) ||
            b.estBytes - a.estBytes,
        );
      default: return [...remaining].sort((a, b) => a.createdAt - b.createdAt);
    }
  }, [monthAssets, setAside, kept, sort]);

  const cardW = Math.min(width * 0.30, 145);
  const items = useMemo(
    () =>
      queue.map((a, i) => ({
        key: a.id,
        label: `${a.month}.${String(a.day).padStart(2, '0')}`,
        sublabel: formatBytes(a.estBytes),
        card:
          i === selected ? (
            <DraggableCard
              asset={a}
              width={cardW}
              tinder={tinderDelete}
              onSetAside={(x) => setSetAside((s) => [...s, x])}
              onKeep={(x) => setKept((s) => [...s, x])}
            />
          ) : (
            <PlainCard asset={a} />
          ),
      })),
    [queue, selected, cardW, tinderDelete],
  );

  const confirmDelete = () => {
    if (!setAside.length) return;
    Alert.alert(
      `Delete ${setAside.length} items from ${MONTH_NAMES[month - 1]} ${year}?`,
      `About ${formatBytes(sumBytes(setAside))}. They go to Recently Deleted first.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              await deleteAssets(setAside.map((a) => a.id));
              removeAssets(setAside.map((a) => a.id));
              setDone({ count: setAside.length, bytes: sumBytes(setAside) });
              setSetAside([]);
            } catch {
              Alert.alert('Not deleted', 'System confirmation declined. Your picks are kept.');
            }
          },
        },
      ],
    );
  };

  if (done) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.stamp}>{MONTH_NAMES[month - 1]} Cleaned ✓</Text>
        <Text style={styles.muted}>{done.count} items · about {formatBytes(done.bytes)} freed</Text>
        <Pressable style={styles.cta} onPress={() => router.back()}>
          <Text style={styles.ctaText}>Back to flipbook</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      {queue.length ? (
        <ProtractorWheel
          items={items}
          cardW={cardW}
          cardH={cardW * 1.72}
          onSelect={setSelected}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.muted}>All caught up for {MONTH_NAMES[month - 1]}.</Text>
        </View>
      )}

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.head} pointerEvents="box-none">
          <Pressable style={styles.pill} onPress={() => router.back()}>
            <Text style={styles.pillText}>‹ {year}</Text>
          </Pressable>
          <Pressable style={styles.circleBtn} onPress={() => setSortOpen(true)}>
            <Text style={styles.circleIcon}>⇅</Text>
          </Pressable>
        </View>
        <View style={styles.foot} pointerEvents="box-none">
          <Pressable
            style={styles.pill}
            disabled={!setAside.length}
            onPress={() => setSetAside((s) => s.slice(0, -1))}>
            <Text style={styles.pillText}>↩ Undo</Text>
          </Pressable>
          <Text style={styles.muted}>{setAside.length} · {formatBytes(sumBytes(setAside))}</Text>
          <Pressable
            style={[styles.pill, setAside.length > 0 && styles.deleteBtn]}
            disabled={!setAside.length}
            onPress={confirmDelete}>
            <Text style={styles.pillText}>Delete {setAside.length || ''}</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
        <Pressable style={styles.sheetWrap} onPress={() => setSortOpen(false)}>
          <View style={styles.sheet}>
            {SORTS.map((s) => (
              <Pressable
                key={s.key}
                style={styles.sheetRow}
                onPress={() => { setSort(s.key); setSortOpen(false); }}>
                <Text style={styles.sheetText}>{sort === s.key ? '✓ ' : '   '}{s.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  center: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', gap: hp(2), padding: wp(6) },
  overlay: { flex: 1, justifyContent: 'space-between' },
  head: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: wp(5), paddingTop: hp(1) },
  pill: {
    backgroundColor: 'rgba(44,44,46,0.92)', borderRadius: 999,
    paddingHorizontal: 18, paddingVertical: 12,
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.12)',
  },
  pillText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  circleBtn: {
    width: 52, height: 52, borderRadius: 999, backgroundColor: 'rgba(44,44,46,0.92)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.12)',
  },
  circleIcon: { color: '#fff', fontSize: 20 },
  foot: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 28,
  },
  deleteBtn: { backgroundColor: colors.red },
  muted: { color: colors.muted, fontSize: 14 },
  card: {
    flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: '#1C1C1E',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.16)',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 10 },
  },
  red: { backgroundColor: colors.red },
  green: { backgroundColor: '#1ED760' },
  swipeTag: {
    position: 'absolute', top: 16, fontSize: 15, fontWeight: '900',
    borderWidth: 2.5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
    overflow: 'hidden',
  },
  acceptTag: { left: 12, color: '#FF3B30', borderColor: '#FF3B30', transform: [{ rotateZ: '-10deg' }] },
  rejectTag: { right: 12, color: '#1ED760', borderColor: '#1ED760', transform: [{ rotateZ: '10deg' }] },
  label: {
    position: 'absolute', left: 10, bottom: 10,
    backgroundColor: 'rgba(28,28,30,0.82)', borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.2)',
  },
  labelCover: { backgroundColor: '#FFD60A', left: undefined, right: 10, bottom: undefined, top: 10 },
  labelText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  stamp: {
    color: colors.green, fontFamily: serif, fontSize: 34,
    borderWidth: 3, borderColor: colors.green, borderRadius: 14,
    paddingHorizontal: 22, paddingVertical: 12, transform: [{ rotateZ: '-6deg' }],
  },
  cta: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 28, paddingVertical: 15 },
  ctaText: { color: '#000', fontWeight: '700' },
  sheetWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'flex-end', padding: 20, paddingTop: 84 },
  sheet: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 10, minWidth: 215 },
  sheetRow: { paddingVertical: 13, paddingHorizontal: 14 },
  sheetText: { color: '#fff', fontSize: 16 },
});
