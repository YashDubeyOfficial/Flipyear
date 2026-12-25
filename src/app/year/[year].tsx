/* eslint-disable react-hooks/immutability -- Reanimated shared values are mutable by design */
import * as Haptics from 'expo-haptics';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue,
  runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue,
  withDecay, withSpring, withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MONTHS, MONTH_NAMES, useLibrary, type PhotoAsset } from '@/lib/media';
import { serif } from '@/lib/theme';

/**
 * M1–M4 — exact calendar spread from the recording: a wide open book wider
 * than the screen, centre fold crease, SEP serif + mini month strip + 09,
 * weekday pills, thin grid, red weekend numbers, photos filling day cells,
 * neighbouring months peeking behind. Drag to flip with a spring settle.
 */
const MONTH_COLORS = [
  '#B03A3A', '#C46A1B', '#2E7D5B', '#7A2E4D', '#2E6B7D', '#B8860B',
  '#3A6BB0', '#C46A1B', '#A9713F', '#B03A3A', '#5B4A8A', '#2E7D5B',
];
const WEEKDAYS = ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su'];

function MonthSpread({
  year, month, assets, index, progress, pageW, spreadH, landscape, onDayPress,
}: {
  year: number; month: number; assets: PhotoAsset[]; index: number;
  progress: SharedValue<number>; pageW: number; spreadH: number; landscape?: boolean;
  onDayPress: (month: number, day: number) => void;
}) {

  const byDay = useMemo(() => {
    const map = new Map<number, PhotoAsset>();
    for (const a of assets) if (!map.has(a.day)) map.set(a.day, a);
    return map;
  }, [assets]);

  const first = new Date(year, month - 1, 1);
  const startPad = (first.getDay() + 6) % 7; // Monday-first, like the video
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: startPad }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const color = MONTH_COLORS[month - 1];
  const rows = cells.length / 7;
  const cellH = Math.max(28, (spreadH - 96) / rows);


  return (
    <View style={{ width: pageW }} pointerEvents="none">
      {/* stacked page edges behind the spread, like a real book */}
      <View style={[styles.pageStack, { transform: [{ translateY: 7 }, { scaleX: 0.985 }] }]} />
      <View style={[styles.pageStack, { transform: [{ translateY: 13 }, { scaleX: 0.965 }] }]} />
      <View style={styles.spread}>
        {/* centre fold: soft crease gradient, darkest at the spine */}
        <View style={[styles.crease, { left: '46.5%', opacity: 0.025 }]} pointerEvents="none" />
        <View style={[styles.crease, { left: '48.2%', opacity: 0.05 }]} pointerEvents="none" />
        <View style={[styles.crease, { left: '49.55%', opacity: 0.1 }]} pointerEvents="none" />
        <View style={[styles.crease, { left: '50.6%', opacity: 0.05 }]} pointerEvents="none" />
        <View style={[styles.crease, { left: '52.3%', opacity: 0.025 }]} pointerEvents="none" />
        {/* light sweep while flipping */}
        <View style={styles.pageHead}>
          <Text style={[styles.monthTitle, { color }]}>
            {MONTHS[month - 1]} <Text style={styles.monthYear}>{year}</Text>
          </Text>
          <Text style={styles.miniMonths} numberOfLines={1}>
            {MONTHS.map((m, i) => (
              <Text key={m} style={i === month - 1 ? { color, fontWeight: '800' } : undefined}>
                {m}{i < 11 ? ' ' : ''}
              </Text>
            ))}
          </Text>
          <Text style={[styles.monthNum, { color }]}>{String(month).padStart(2, '0')}</Text>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((d) => (
            <View key={d} style={styles.weekCell}>
              <Text style={styles.weekText}>{d}</Text>
            </View>
          ))}
        </View>

        <View style={styles.grid}>
          {cells.map((day, i) => {
            const asset = day ? byDay.get(day) : undefined;
            const weekend = i % 7 >= 5;
            return (
              <Pressable
                key={i}
                style={[styles.cell, { height: cellH }]}
                disabled={!asset}
                onPress={() => day && onDayPress(month, day)}>
                {asset ? (
                  <Image source={{ uri: asset.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : null}
                {day ? (
                  <Text
                    style={[
                      styles.dayNum,
                      weekend && styles.dayNumWeekend,
                      asset && styles.dayNumOnPhoto,
                    ]}>
                    {day}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** One half of a spread, clipped. role decides when it is visible during a flip. */
function BookHalf({
  side, role, index, progress, pageW, spreadH, children,
}: {
  side: 'left' | 'right';
  role: 'baseLeft' | 'baseRight' | 'leafFront' | 'leafBack';
  index: number; progress: SharedValue<number>;
  pageW: number; spreadH: number; children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const floor = Math.floor(progress.value);
    const frac = progress.value - floor;
    let visible = false;
    if (role === 'baseLeft') visible = index === floor;
    if (role === 'baseRight') visible = frac < 0.01 ? index === floor : index === floor + 1;
    if (role === 'leafFront') visible = index === floor && frac > 0.01;
    if (role === 'leafBack') visible = index === floor + 1 && frac > 0.01;
    return { opacity: visible ? 1 : 0 };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{
        position: 'absolute', top: 0, height: spreadH, width: pageW / 2,
        left: role === 'leafFront' || side === 'left' ? 0 : pageW / 2, overflow: 'hidden',
        backfaceVisibility: role === 'leafFront' ? 'hidden' : 'visible',
        borderTopLeftRadius: side === 'left' ? 22 : 0,
        borderBottomLeftRadius: side === 'left' ? 22 : 0,
        borderTopRightRadius: side === 'right' ? 22 : 0,
        borderBottomRightRadius: side === 'right' ? 22 : 0,
      }, style]}>
      <View style={{ width: pageW, marginLeft: side === 'left' ? 0 : -pageW / 2 }}>
        {children}
      </View>
    </Animated.View>
  );
}

/** Stacked month spreads: current page flips over its left edge like a book page. */
function SpreadLayer({ index, progress, pageW, spreadH, children }: {
  index: number; progress: SharedValue<number>; pageW: number; spreadH: number;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const d = index - progress.value;
    const flipping = d < 0 && d > -1;
    return {
      opacity: d <= -1 || d > 1.2 ? 0 : 1,
      zIndex: flipping ? 60 : 50 - Math.round(Math.abs(d) * 10),
      transform: [
        { perspective: 1800 },
        { translateX: flipping ? -pageW / 2 : 0 },
        { rotateY: flipping ? `${d * 180}deg` : '0deg' },
        { translateX: flipping ? pageW / 2 : 0 },
        { scale: d > 0 ? 1 - Math.min(0.05, d * 0.05) : 1 },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: pageW, height: spreadH, backfaceVisibility: 'hidden' }, style]}>
      {children}
    </Animated.View>
  );
}

export default function YearFlipbook() {
  const { year: yearParam } = useLocalSearchParams<{ year: string }>();
  const year = Number(yearParam);
  const { years } = useLibrary();
  const { width, height } = useWindowDimensions();
  // Calendar opens horizontal: force landscape, restore portrait on exit.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    };
  }, []);
  const group = years.find((y) => y.year === year);

  // Whole year always: every month page exists, photos or not.
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const progress = useSharedValue(0);
  const startProgress = useSharedValue(0);
  const [monthIdx, setMonthIdx] = useState(0);
  const lastTick = useRef(0);
  const maxIndex = Math.max(0, months.length - 1);
  const currentMonth = months[Math.min(monthIdx, maxIndex)] ?? 1;

  // green cover intro, like the video: 2026 spread opens and fades
  const cover = useSharedValue(1);
  useEffect(() => {
    const t = setTimeout(() => { cover.value = withTiming(0, { duration: 650 }); }, 420);
    return () => clearTimeout(t);
  }, [cover]);
  const coverStyle = useAnimatedStyle(() => ({
    opacity: cover.value,
    transform: [
      { perspective: 1100 },
      { rotateY: `${(1 - cover.value) * -72}deg` },
      { scale: 0.92 + cover.value * 0.08 },
    ],
  }));

  const onIndexChange = (idx: number) => {
    const clamped = Math.max(0, Math.min(maxIndex, idx));
    if (clamped !== lastTick.current) {
      lastTick.current = clamped;
      setMonthIdx(clamped);
      Haptics.selectionAsync();
    }
  };
  useAnimatedReaction(
    () => Math.round(progress.value),
    (idx) => { runOnJS(onIndexChange)(idx); },
  );


  // Flipping leaf: right half of the spread rotates around the centre spine,
  // exactly like the page turn at ~15s in the recording.
  const leafStyle = useAnimatedStyle(() => {
    const frac = progress.value - Math.floor(progress.value);
    return {
      opacity: frac > 0.01 && frac < 0.99 ? 1 : 0,
      transform: [
        { perspective: 1600 },
        { translateX: -pageW / 4 },
        { rotateY: `${-frac * 180}deg` },
        { translateX: pageW / 4 },
      ],
    };
  });
  const leafShadeStyle = useAnimatedStyle(() => {
    const frac = progress.value - Math.floor(progress.value);
    return { opacity: Math.sin(frac * Math.PI) * 0.08 };
  });

  const landscape = width > height;
  const spreadH = 96 + 6 * (((landscape ? Math.min(width * 0.88, height * 2.35) : width * 0.92) - 36) / 7) / (landscape ? 2.3 : 1.38);
  const pageW = landscape ? Math.min(width * 0.88, height * 2.35) : width * 0.92;
  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8]).failOffsetY([-28, 28])
    .onBegin(() => { startProgress.value = progress.value; })
    .onUpdate((e) => {
      const raw = startProgress.value - e.translationX / (pageW * 1.15);
      progress.value =
        raw < 0 ? raw * 0.32 : raw > maxIndex ? maxIndex + (raw - maxIndex) * 0.32 : raw;
    })
    .onEnd((e) => {
      const velocity = -e.velocityX / (pageW * 1.15);
      const target = Math.max(0, Math.min(maxIndex, Math.round(progress.value + velocity * 0.32)));
      progress.value = withSpring(target, { damping: 26, stiffness: 68, mass: 1.1, velocity: velocity * 0.6 });
    });

  return (
    <View style={styles.root}>
      {/* dark green gradient feel from the video */}
      <View style={styles.bgGlow} pointerEvents="none" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.head}>
          <Pressable style={styles.circleBtn} onPress={() => router.back()}>
            <Text style={styles.circleIcon}>‹</Text>
          </Pressable>
          <Pressable
            style={styles.circleBtn}
            onPress={() => router.push({ pathname: '/create', params: { year } })}>
            <Text style={styles.circleIcon}>🖼</Text>
          </Pressable>
        </View>
        <Text style={styles.title}>My {year}</Text>

        <GestureDetector gesture={pan}>
          <View style={[styles.stage, { height: landscape ? height * 0.66 : height * 0.46 }]}>
            <View style={{ width: pageW, height: spreadH, alignSelf: 'center' }}>
              {months.map((month, i) => (
                <SpreadLayer key={month} index={i} progress={progress} pageW={pageW} spreadH={spreadH}>
                  <MonthSpread
                    year={year} month={month}
                    assets={group?.months.get(month) ?? []}
                    index={i} progress={progress} pageW={pageW} spreadH={spreadH} landscape={landscape}
                    onDayPress={() => {}}
                  />
                </SpreadLayer>
              ))}
            </View>

            <Animated.View style={[styles.cover, { width: pageW * 0.92 }, coverStyle]} pointerEvents="none">
              <View style={styles.foldShadow} />
              <Text style={styles.coverYear}>{year}</Text>
            </Animated.View>
          </View>
        </GestureDetector>

        <View style={styles.foot}>
          <Pressable
            style={styles.videoBtn}
            onPress={() => router.push({ pathname: '/create', params: { year } })}>
            <Text style={styles.videoIcon}>▷</Text>
          </Pressable>
          <Pressable
            style={styles.cleanBtn}
            onPress={() =>
              router.push({ pathname: '/cleanup', params: { year, month: currentMonth } })
            }>
            <Text style={styles.cleanText}>
              ✦ Clean Up {monthIdx === 0 && months[0] === 1 ? 'Photos' : MONTH_NAMES[currentMonth - 1]}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  bgGlow: {
    position: 'absolute', left: -340, top: -340, width: 760, height: 760,
    borderRadius: 999, backgroundColor: 'rgba(24,80,44,0.10)',
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 6 },
  circleBtn: {
    width: 54, height: 54, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center', justifyContent: 'center',
  },
  circleIcon: { color: '#fff', fontSize: 24 },
  title: { color: '#fff', fontSize: 24, fontWeight: '700', textAlign: 'center', marginTop: 18 },
  stage: { marginTop: 28, width: '100%', alignItems: 'center', justifyContent: 'center' },
  spreadWrap: { position: 'absolute', alignSelf: 'center' },
  spread: {
    backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 18,
    paddingTop: 14, paddingBottom: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 24, shadowOffset: { width: 0, height: 14 },
  },
  foldShadow: {
    position: 'absolute', top: 0, bottom: 0, left: '49.2%', width: '1.6%',
    backgroundColor: 'rgba(0,0,0,0.10)', zIndex: 3,
  },
  crease: {
    position: 'absolute', top: 0, bottom: 0, width: '1.4%',
    backgroundColor: '#3A2E22', zIndex: 3,
  },
  flipShadow: { backgroundColor: '#1A1208', zIndex: 4, borderRadius: 20 },
  pageStack: {
    position: 'absolute', left: 6, right: 6, top: 0, bottom: 0,
    backgroundColor: '#EFE9DF', borderRadius: 20,
  },
  pageHead: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  monthTitle: { fontFamily: serif, fontSize: 34, fontWeight: '800' },
  monthYear: { fontSize: 13, color: '#B9AFA3', fontFamily: serif },
  miniMonths: { flex: 1, fontSize: 7.5, color: '#C9BFB2', letterSpacing: 0 },
  monthNum: { fontFamily: serif, fontSize: 32, fontWeight: '800' },
  weekRow: { flexDirection: 'row', gap: 3, marginTop: 8, marginBottom: 4 },
  weekCell: {
    flex: 1, backgroundColor: '#F1E9E2', borderRadius: 6,
    alignItems: 'center', paddingVertical: 3,
  },
  weekText: { fontSize: 10, color: '#A08B78', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 0.5, borderLeftWidth: 0.5, borderColor: '#E8E0D6' },
  cell: {
    width: '14.2857%', aspectRatio: 1.38, overflow: 'hidden',
    borderRightWidth: 0.5, borderBottomWidth: 0.5, borderColor: '#E8E0D6',
  },
  dayNum: { fontSize: 10.5, color: '#333', textAlign: 'right', margin: 3 },
  dayNumWeekend: { color: '#D64545' },
  dayNumOnPhoto: { color: '#fff', fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 3 },
  leaf: {
    position: 'absolute', alignSelf: 'center', height: 264, top: '50%', marginTop: -132,
    backgroundColor: '#FFFFFF', borderTopRightRadius: 20, borderBottomRightRadius: 20,
    transformOrigin: '0% 50%', zIndex: 60, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: -6, height: 8 },
  },
  leafShade: { backgroundColor: '#2A1E12' },
  leafHead: { height: 34, margin: 14, borderRadius: 6, backgroundColor: '#F3EDE3' },
  leafRow: { height: 30, marginHorizontal: 14, marginTop: 6, borderRadius: 4, backgroundColor: '#F7F2E9' },
  cover: {
    position: 'absolute', alignSelf: 'center', height: 250, borderRadius: 22,
    backgroundColor: '#1ED760', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  coverYear: { color: '#EFFFF2', fontFamily: serif, fontSize: 76, fontWeight: '800' },
  empty: { color: 'rgba(255,255,255,0.55)' },
  foot: { zIndex: 80, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14, marginTop: 'auto', paddingBottom: 30 },
  videoBtn: {
    width: 74, height: 56, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center', justifyContent: 'center',
  },
  videoIcon: { color: '#fff', fontSize: 20 },
  cleanBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999,
    paddingHorizontal: 28, paddingVertical: 17,
  },
  cleanText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

function width0() { return 180; }
