import {
  Canvas, Fill, ImageShader, Shader, Skia, useImage, useTypeface, type SkImage, type SkTypeface,
} from '@shopify/react-native-skia';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from 'react';
import { Image, PixelRatio, StyleSheet } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { posters, type Poster } from '@/theme/posters';
import { colors } from '@/theme/theme';
import { curl, curlRange } from './curl';

/** Size of the app mark. Keep equal to imageWidth of expo-splash-screen in app.json. */
const MARK = 160;

/** Milliseconds on the splash clock: when each page starts to turn, and how long a turn takes. */
const TURN = 760;
const STARTS = [90, 380, 670, 1780];
const END = STARTS[3] + TURN;
/** Longest step the clock takes in one frame. A phone that stalls while starting pauses here and skips no page. */
const STEP = 34;
/** Never keep anyone from the app, even if a picture or the font does not load. */
const PATIENCE = 4000;

const THIS_YEAR = new Date().getFullYear();
const YEARS: { year: number; poster: Poster }[] = [
  { year: THIS_YEAR - 2, poster: posters.saffron },
  { year: THIS_YEAR - 1, poster: posters.rose },
  { year: THIS_YEAR, poster: posters.green },
];

type Sheet = { image: SkImage; back: string };
type Size = { width: number; height: number };

function paint({ width, height }: Size, draw: (canvas: ReturnType<SkSurface['getCanvas']>) => void) {
  const scale = Math.min(PixelRatio.get(), 2.5);
  const surface = Skia.Surface.Make(Math.round(width * scale), Math.round(height * scale));
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.scale(scale, scale);
  draw(canvas);
  surface.flush();
  return surface.makeImageSnapshot();
}
type SkSurface = NonNullable<ReturnType<typeof Skia.Surface.Make>>;

const ink = (color: string) => {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  return paint;
};

/** The first page: exactly what the native splash shows. */
function markPage(size: Size, mark: SkImage) {
  return paint(size, (canvas) => {
    canvas.drawColor(Skia.Color(colors.bg));
    canvas.drawImageRect(
      mark,
      Skia.XYWHRect(0, 0, mark.width(), mark.height()),
      Skia.XYWHRect((size.width - MARK) / 2, (size.height - MARK) / 2, MARK, MARK),
      ink('#FFFFFF'),
    );
  });
}

/** A year as a poster. The digits sit in the same place on every page, so turning them counts up. */
function yearPage(size: Size, insets: EdgeInsets, face: SkTypeface, year: number, { page, ink: color }: Poster, name: boolean) {
  const { width, height } = size;
  const left = insets.left + Math.max(20, width * 0.055);
  const room = width - left - insets.right - Math.max(20, width * 0.055);
  const text = String(year);
  // Tall windows stack the digits in pairs; wide ones, such as an open foldable, set them in one line.
  const lines = width < height * 0.8 ? [text.slice(0, 2), text.slice(2)] : [text];
  const at100 = Skia.Font(face, 100);
  const widest = (rows: string[]) => Math.max(...rows.map((row) => at100.measureText(row).width));
  const capHeight = 0.67;
  const fontSize = Math.min((room / widest(lines)) * 100, (height * 0.6) / (lines.length * capHeight * 1.08));
  const font = Skia.Font(face, fontSize);
  const line = fontSize * capHeight * 1.1;
  const block = line * lines.length;

  return paint(size, (canvas) => {
    canvas.drawColor(Skia.Color(page));
    const top = Math.max(insets.top + 24, (height - block) * 0.42);
    lines.forEach((row, i) => {
      // Ink starts on the margin, not at the digit's side bearing.
      const x = left - font.measureText(row).x;
      canvas.drawText(row, x, top + fontSize * capHeight + i * line, ink(color), font);
    });
    if (!name) return;
    const words = 'Flipbook Cleaner';
    const wordSize = Math.min((room / widest([words])) * 100, 54);
    const wordFont = Skia.Font(face, wordSize);
    canvas.drawText(words, left - wordFont.measureText(words).x, height - Math.max(insets.bottom + 34, height * 0.07), ink('#FFFFFF'), wordFont);
  });
}

/** One page of the book, turned by the clock. */
function Page({ sheet, size, start, clock }: { sheet: Sheet; size: Size; start: number; clock: SharedValue<number> }) {
  const { width, height } = size;
  const range = curlRange(width, height);
  const back = Array.from(Skia.Color(sheet.back)).slice(0, 3);
  const uniforms = useDerivedValue(() => {
    const t = Math.min(1, Math.max(0, (clock.get() - start) / TURN));
    const eased = Easing.bezierFn(0.5, 0.05, 0.4, 0.95)(t);
    return { size: [width, height], at: range.from + (range.to - range.from) * eased, r: range.r, back };
  });
  const opacity = useDerivedValue(() => (clock.get() >= start + TURN ? 0 : 1));
  return (
    <Fill opacity={opacity}>
      <Shader source={curl} uniforms={uniforms}>
        <ImageShader image={sheet.image} fit="fill" rect={{ x: 0, y: 0, width, height }} />
      </Shader>
    </Fill>
  );
}

/**
 * Opening animation: the native splash is the top page of a flipbook. It curls away, the years
 * count up to this one, and the last page turns to show the app itself.
 */
export function SplashIntro({ onDone }: { onDone: () => void }) {
  // Measured, because the window size leaves out the system bars on some Android phones.
  const [size, setSize] = useState<Size | null>(null);
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const face = useTypeface(require('@/assets/fonts/SourceSerif4-Black.ttf'));
  const mark = useImage(require('@/assets/images/splash-icon.png'));
  const [covered, setCovered] = useState(false);
  const clock = useSharedValue(0);
  const length = still ? 500 : END;
  const { setActive } = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (clock.get() >= length) return;
    clock.set(Math.min(length, clock.get() + Math.min(STEP, timeSincePreviousFrame ?? 0)));
    if (clock.get() >= length) scheduleOnRN(onDone);
  }, false);

  const sheets = useMemo(() => {
    if (still || !size || !face || !mark) return null;
    const pages = [
      { image: markPage(size, mark), back: '#2A332F' },
      ...YEARS.map(({ year, poster }, i) => ({
        image: yearPage(size, insets, face, year, poster, i === YEARS.length - 1), back: poster.back,
      })),
    ];
    return pages.every((page): page is Sheet => page.image !== null) ? pages : null;
  }, [still, size, face, mark, insets]);

  const ready = covered && (still || sheets !== null);
  useEffect(() => {
    if (!ready) return;
    // Two frames, so the first page is on screen before the native splash goes.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        SplashScreen.hide();
        setActive(true);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, setActive]);

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => { SplashScreen.hide(); onDone(); }, PATIENCE);
    return () => clearTimeout(timer);
  }, [ready, onDone]);

  // A copy of the native splash. The canvas paints a moment after it mounts, and this covers for it.
  const coverStyle = useAnimatedStyle(() => ({
    opacity: still ? 1 - Math.max(0, clock.get() - 150) / 350 : clock.get() < STARTS[0] ? 1 : 0,
  }));

  return (
    <Animated.View
      accessible
      accessibilityLabel="Flipbook Cleaner"
      onLayout={({ nativeEvent: { layout } }) => {
        setSize((old) => (old?.width === layout.width && old.height === layout.height
          ? old : { width: layout.width, height: layout.height }));
      }}
      style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}>
        <Image
          source={require('@/assets/images/splash-icon.png')}
          fadeDuration={0}
          onLoadEnd={() => setCovered(true)}
          style={styles.mark}
        />
      </Animated.View>
      {sheets && size ? (
        <Canvas style={StyleSheet.absoluteFill}>
          {sheets.map((sheet, i) => (
            <Page key={i} sheet={sheet} size={size} start={STARTS[i]} clock={clock} />
          )).reverse()}
        </Canvas>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  mark: { width: MARK, height: MARK },
});
