import * as Haptics from 'expo-haptics';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CoverHalf, PageHalf, dayAt, pageGeometry, photosByDay, type Side } from '@/components/book/MonthPage';
import type { PhotoAsset } from '@/lib/media';
import { monthColor, yearColor } from '@/theme/palette';
import { useTheme } from '@/theme/themes';

/**
 * A real book: every spread is two half pages hinged at the spine.
 * Spread 0 is the cover, 1..12 are the months. Turning from n to n+1 lifts the
 * right half of n; past upright it becomes the left half of n+1. Only that leaf
 * ever moves: the pages under it and the page edges beside it stay put.
 */
const REST = 23.7; // degrees each half leans toward the viewer
const SWING = 180 - REST * 2;
const PERSPECTIVE = 2.36;
const LAST_SPREAD = 12;
export const FLIP = { damping: 25, stiffness: 150, mass: 1 };
/** Size of the book at rest, page edges and covers included, as fractions of `b`. */
export const BOOK_WIDTH = 0.9;
export const BOOK_HEIGHT = 0.66;

/** Page edges showing beside the top page, from the outermost in. */
const SHEETS = [
  { reach: 0.0135, color: '#D9D6D2' },
  { reach: 0.009, color: '#F1EFEC' },
  { reach: 0.0045, color: '#DEDBD7' },
];
const BOARD = 0.021; // how far the cover board sticks out

const SPREADS = Array.from({ length: LAST_SPREAD + 1 }, (_, i) => i);
/** The colour of each spread: the year's for the cover, then one for each month. */
export const spreadColors = (year: number, coverSlot: number) =>
  SPREADS.map((s) => (s <= coverSlot ? yearColor(year) : monthColor(s)));
/** Follows the pages, so the colour changes while a leaf turns. */
export function useSpreadColor(year: number, coverSlot: number, progress: SharedValue<number>) {
  const colors = spreadColors(year, coverSlot);
  return useAnimatedStyle(() => ({ backgroundColor: interpolateColor(progress.get(), SPREADS, colors) }));
}

function clamp01(v: number) {
  'worklet';
  return Math.max(0, Math.min(1, v));
}

const outerCorners = (right: boolean, r: number) =>
  right
    ? { borderTopRightRadius: r, borderBottomRightRadius: r }
    : { borderTopLeftRadius: r, borderBottomLeftRadius: r };

/** A box centred on the spine, padded by clear pixels, which keeps slanted edges smooth. */
function hingeBox(b: number) {
  const w = b * (0.427 + BOARD) + 2;
  const h = b * (0.58 + 0.014) + 4;
  return { w, h, frame: { width: w * 2, height: h, marginLeft: -w, marginTop: -h / 2 } };
}

function HingedHalf({ side, spread, progress, b, children }: {
  side: Side; spread: number; progress: SharedValue<number>; b: number; children: ReactNode;
}) {
  const half = b * 0.427;
  const height = b * 0.58;
  const right = side === 'right';
  const box = hingeBox(b);

  const pageStyle = useAnimatedStyle(() => {
    const ahead = right ? progress.get() - spread : spread - progress.get();
    const angle = REST + clamp01(ahead) * SWING;
    return {
      // Drawn only while it faces the viewer and is not fully covered.
      opacity: angle < 90 && ahead > -0.999 ? 1 : 0,
      transform: [{ perspective: PERSPECTIVE * b }, { rotateY: `${right ? -angle : angle}deg` }],
    };
  });
  const shadeStyle = useAnimatedStyle(() => {
    const ahead = right ? progress.get() - spread : spread - progress.get();
    // The leaf darkens as it stands up; the page under it lies in its shadow.
    return { opacity: Math.sin(clamp01(ahead) * Math.PI) * 0.18 + clamp01(-ahead) * 0.2 };
  });

  return (
    <Animated.View
      pointerEvents="none"
      shouldRasterizeIOS
      renderToHardwareTextureAndroid
      style={[styles.hinge, box.frame, { zIndex: right ? LAST_SPREAD + 1 - spread : spread + 1 }, pageStyle]}>
      <View style={{ position: 'absolute', top: (box.h - height) / 2, left: right ? box.w : box.w - half, width: half, height }}>
        {children}
        <Animated.View style={[StyleSheet.absoluteFill, styles.shade, outerCorners(right, b * 0.068), shadeStyle]} />
      </View>
    </Animated.View>
  );
}

/** The still part of the book on one side: cover board and page edges. */
function BookBlock({ side, b, year, progress, from }: {
  side: Side; b: number; year: number; progress: SharedValue<number>;
  /** Spread whose turning lays the first page on the left. */
  from: number;
}) {
  const right = side === 'right';
  const half = b * 0.427;
  const box = hingeBox(b);
  const layer = (reach: number, extra: number) => {
    const h = b * (0.58 + extra);
    return [
      { position: 'absolute', top: (box.h - h) / 2, height: h, width: half + b * reach } as const,
      right ? { left: box.w } : { right: box.w },
      outerCorners(right, b * (0.068 + reach / 2)),
    ];
  };
  const board = useSpreadColor(year, from, progress);
  // Nothing lies on the left until the first leaf lands, nor on the right after the last.
  const style = useAnimatedStyle(() => ({
    opacity: right ? clamp01((LAST_SPREAD - progress.get()) * 12) : clamp01((progress.get() - from - 0.9) * 12),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      shouldRasterizeIOS
      renderToHardwareTextureAndroid
      style={[
        styles.hinge, box.frame,
        { transform: [{ perspective: PERSPECTIVE * b }, { rotateY: `${right ? -REST : REST}deg` }] },
        style,
      ]}>
      <Animated.View style={[layer(BOARD, 0.014), board]} />
      {SHEETS.map((s) => <View key={s.reach} style={[layer(s.reach, 0), { backgroundColor: s.color }]} />)}
    </Animated.View>
  );
}

export function YearBook({ year, months, b, progress, coverSlot, goal, turned = false, onSpread, onDay }: {
  year: number;
  months?: Map<number, PhotoAsset[]>;
  b: number;
  /** Fractional spread index; the screen may drive it for the opening. */
  progress: SharedValue<number>;
  /** Position the cover sits at. While opening it lies right before the first month shown. */
  coverSlot: number;
  /** A spread being travelled to, so that every page on the way is there to turn. */
  goal: number | null;
  /** The book lies in a QuarterTurn. Drags are reported for the screen, not for the turned book. */
  turned?: boolean;
  onSpread: (spread: number) => void;
  /** A day with photos was tapped. */
  onDay: (month: number, day: number) => void;
}) {
  const [current, setCurrent] = useState(coverSlot);
  // Where the drag began, or null between drags. The first move sets it: onStart can
  // arrive after that move, which showed the page of the drag before for an instant.
  const start = useSharedValue<number | null>(null);
  const color = yearColor(year);
  const { bookShadow } = useTheme();
  const photos = useMemo(
    () => Array.from({ length: 12 }, (_, i) => photosByDay(months?.get(i + 1) ?? [])),
    [months],
  );

  const change = (spread: number) => {
    setCurrent(spread);
    onSpread(spread);
    Haptics.selectionAsync();
  };
  useAnimatedReaction(
    () => Math.max(coverSlot, Math.min(LAST_SPREAD, Math.round(progress.get()))),
    (spread, previous) => {
      if (previous !== null && spread !== previous) scheduleOnRN(change, spread);
    },
  );

  const travel = b * 0.8;
  const [along, across]: [[number, number], [number, number]] = [[-8, 8], [-24, 24]];
  const pan = (turned ? Gesture.Pan().activeOffsetY(along).failOffsetX(across) : Gesture.Pan().activeOffsetX(along).failOffsetY(across))
    .onUpdate((e) => {
      const began = start.get() ?? progress.get();
      if (start.get() === null) start.set(began);
      const raw = began - (turned ? e.translationY : e.translationX) / travel;
      // One leaf per drag, as with a hand. The first and last page give a little, then resist.
      const from = Math.round(began);
      const page = Math.max(from - 1, Math.min(from + 1, raw));
      progress.set(
        page < coverSlot ? coverSlot + (page - coverSlot) * 0.2
          : page > LAST_SPREAD ? LAST_SPREAD + (page - LAST_SPREAD) * 0.2
            : page,
      );
    })
    .onEnd((e) => {
      const velocity = -(turned ? e.velocityY : e.velocityX) / travel;
      const from = Math.round(start.get() ?? progress.get());
      const next = Math.max(from - 1, Math.min(from + 1, Math.round(progress.get() + velocity * 0.24)));
      const target = Math.max(coverSlot, Math.min(LAST_SPREAD, next));
      progress.set(withSpring(target, { ...FLIP, velocity }));
    })
    .onFinalize(() => { start.set(null); });

  const [area, setArea] = useState({ w: 0, h: 0 });
  const press = (month: number, x: number, y: number) => {
    const day = dayAt(pageGeometry(b, year, month), x, y);
    if (day === null || !photos[month - 1].has(day)) return;
    Haptics.selectionAsync();
    onDay(month, day);
  };
  const tap = Gesture.Tap().maxDistance(10).onEnd((e) => {
    const at = progress.get();
    const month = Math.round(at);
    if (month <= coverSlot || Math.abs(at - month) > 0.02) return;
    // From the screen back onto the page, which leans toward the viewer around the spine.
    const sx = e.x - area.w / 2;
    const lean = (REST * Math.PI) / 180;
    const depth = PERSPECTIVE * b;
    const reach = (Math.abs(sx) * depth) / (depth * Math.cos(lean) + Math.abs(sx) * Math.sin(lean));
    const y = (e.y - area.h / 2) * (1 - (reach * Math.sin(lean)) / depth);
    scheduleOnRN(press, month, Math.sign(sx) * reach, y);
  });

  const spreads = [];
  const low = Math.max(coverSlot, Math.min(current - 2, goal ?? current));
  const high = Math.min(LAST_SPREAD, Math.max(current + 2, goal ?? current));
  for (let s = low; s <= high; s++) spreads.push(s);

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <View style={styles.stage} onLayout={({ nativeEvent: { layout } }) => setArea({ w: layout.width, h: layout.height })}>
        <View style={styles.spine}>
          <View
            style={[
              styles.shadow,
              { width: b * 0.66, height: b * 0.2, marginLeft: -b * 0.33, top: b * 0.04, borderRadius: b * 0.08 },
              { boxShadow: `0px ${b * 0.2}px ${b * 0.13}px ${bookShadow}` },
            ]}
          />
          <BookBlock side="left" b={b} year={year} progress={progress} from={coverSlot} />
          <BookBlock side="right" b={b} year={year} progress={progress} from={coverSlot} />
          {spreads.flatMap((s) =>
            (['left', 'right'] as const).map((side) => (
              <HingedHalf key={`${s}-${side}`} side={side} spread={s} progress={progress} b={b}>
                {s === coverSlot ? (
                  <CoverHalf side={side} year={year} b={b} color={color} />
                ) : (
                  <PageHalf side={side} year={year} month={s} b={b} photos={photos[s - 1]} />
                )}
              </HingedHalf>
            )),
          )}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  spine: { width: 0, height: 0 },
  hinge: { position: 'absolute', left: 0, top: 0 },
  shade: { backgroundColor: '#000000' },
  shadow: { position: 'absolute', left: 0, backgroundColor: '#000000' },
});
