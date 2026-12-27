import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * The app icon without its tile, taken apart. At rest the layers are exactly the picture of the
 * native splash (splash-icon.png, `imageWidth` in app.json); change them together.
 */
const SIZE = 150;
const FRONT = require('../../../assets/images/splash/front.png');
/** The coloured pages, the last one first. `x` and `y` are how far a page's middle is from the front page's, in parts of SIZE. */
const PAGES = [
  { image: require('../../../assets/images/splash/back-3.png'), x: 0.096, y: 0.041, turn: 10.5 },
  { image: require('../../../assets/images/splash/back-2.png'), x: 0.063, y: 0.03, turn: 7 },
  { image: require('../../../assets/images/splash/back-1.png'), x: 0.031, y: 0.017, turn: 3.5 },
];
/** Middle of the front page inside the picture. */
const MIDDLE = { x: 0.4346, y: 0.4936 };

/** Milliseconds on the splash clock. */
const TUCK = { at: 80, for: 360 };
const FAN = { at: 440, for: 640 };
const PAGE_GAP = 50;
const NAME = { at: 560, for: 420 };
const LEAVE = { at: 1500, for: 300 };
const END = LEAVE.at + LEAVE.for;
/** Longest step the clock takes in one frame, so a phone that stalls while starting skips nothing. */
const STEP = 34;
/** The native splash never waits longer than this for the pictures. */
const PATIENCE_MS = 1500;

/** How far a part of the opening has come, 0 to 1. */
function part({ at, for: length }: typeof TUCK, now: number) {
  'worklet';
  return Math.min(1, Math.max(0, (now - at) / length));
}

function Page({ page: { image, x, y, turn }, order, clock, still, onLoad }: {
  page: (typeof PAGES)[number]; order: number; clock: SharedValue<number>; still: boolean; onLoad: () => void;
}) {
  const style = useAnimatedStyle(() => {
    const now = clock.get() - order * PAGE_GAP;
    const tucked = still ? 0
      : Easing.inOut(Easing.quad)(part(TUCK, now)) - Easing.out(Easing.back(1.6))(part(FAN, now));
    return {
      transform: [
        { translateX: -x * SIZE * tucked }, { translateY: -y * SIZE * tucked }, { rotateZ: `${turn * tucked}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.layer, { transformOrigin: [(MIDDLE.x + x) * SIZE, (MIDDLE.y + y) * SIZE, 0] }, style]}>
      <Image source={image} fadeDuration={0} onLoadEnd={onLoad} style={styles.layer} />
    </Animated.View>
  );
}

/** Opening animation: the icon's pages slip behind its front page and fan out again, then the name appears. */
export function SplashIntro({ onDone }: { onDone: () => void }) {
  const still = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const loaded = useRef(0);
  const clock = useSharedValue(0);
  const { setActive } = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (clock.get() >= END) return;
    clock.set(Math.min(END, clock.get() + Math.min(STEP, timeSincePreviousFrame ?? 0)));
    if (clock.get() >= END) scheduleOnRN(onDone);
  }, false);

  const onLoad = useCallback(() => {
    loaded.current += 1;
    if (loaded.current > PAGES.length) setDrawn(true);
  }, []);
  useEffect(() => {
    const late = setTimeout(() => setDrawn(true), PATIENCE_MS);
    return () => clearTimeout(late);
  }, []);
  useEffect(() => {
    if (!drawn) return;
    // Two frames, so the icon is on screen before the native splash goes.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        SplashScreen.hide();
        setActive(true);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [drawn, setActive]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - part(LEAVE, clock.get()) }));
  const nameStyle = useAnimatedStyle(() => ({ opacity: Easing.out(Easing.quad)(part(NAME, clock.get())) }));

  return (
    <Animated.View accessible accessibilityLabel="Flipsy" style={[StyleSheet.absoluteFill, styles.root, rootStyle]}>
      <View style={{ width: SIZE, height: SIZE }}>
        {PAGES.map((page, i) => (
          <Page key={page.turn} page={page} order={PAGES.length - 1 - i} clock={clock} still={still} onLoad={onLoad} />
        ))}
        <Image source={FRONT} fadeDuration={0} onLoadEnd={onLoad} style={styles.layer} />
      </View>
      <View style={styles.below}>
        <Animated.View style={nameStyle}>
          <Text allowFontScaling={false} style={styles.name}>Flipsy</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Same colour as the native splash in app.json.
  root: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  below: { position: 'absolute', left: 0, right: 0, top: '50%', marginTop: SIZE / 2 + 26, alignItems: 'center' },
  name: { color: '#FFFFFF', fontSize: 30, fontWeight: '600', letterSpacing: -0.6 },
});
