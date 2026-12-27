import {
  Canvas, Circle, Group, Image, Skia, makeImageFromView, type SkImage,
} from '@shopify/react-native-skia';
import {
  createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode,
} from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Easing, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useSettings, type ThemeMode } from '@/lib/settings';

/** Bursts out of the button at once, then slows down toward the far corner. */
const REVEAL = { duration: 720, easing: Easing.bezier(0.3, 0.1, 0.2, 1) };
/** Radius of the button itself, where the circle starts. */
const START = 24;
/** The glow running along the edge of the circle: warm for the light theme, blue for the dark one. */
const GLOW = { light: '#FFD84D', dark: '#7C8CFF' };

/** Rings on top of each other make a soft edge. A real blur this large is too slow to animate. */
const RINGS = [44, 30, 18, 8, 3];

export type Point = { x: number; y: number };
const SwitchTheme = createContext<(mode: ThemeMode, from?: Point) => void>(() => {});
export const useSwitchTheme = () => useContext(SwitchTheme);

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

type Old = { image: SkImage; next: ThemeMode; from: Point };

/** The old theme with a growing hole. Mounted anew for each change, so its values never restart halfway. */
function Burst({ image, next, from: { x, y }, width, height, progress }: Old & {
  width: number; height: number; progress: SharedValue<number>;
}) {
  // Past the farthest corner, so the glow has left the screen at the end.
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 40;
  const radius = useDerivedValue(() => (progress.get() > 0 ? START + progress.get() * (reach - START) : 0.01));
  const hole = useDerivedValue(() =>
    Skia.Path.Circle(x, y, progress.get() > 0 ? START + progress.get() * (reach - START) : 0.01));
  const glow = useDerivedValue(() => (progress.get() > 0 ? 0.9 * (1 - progress.get()) : 0));
  return (
    <Canvas style={styles.fill}>
      <Group clip={hole} invertClip>
        <Image image={image} x={0} y={0} width={width} height={height} fit="fill" />
      </Group>
      <Group opacity={glow}>
        {RINGS.map((w) => <Circle key={w} cx={x} cy={y} r={radius} style="stroke" strokeWidth={w} color={`${GLOW[next]}40`} />)}
      </Group>
    </Canvas>
  );
}

/**
 * Changes the theme with a circle that bursts out of the button that was pressed. A picture of the old
 * theme lies on top and the circle is cut out of it, so the live new theme shows through.
 */
export function ThemeReveal({ children }: { children: ReactNode }) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const busy = useRef(false);
  const { width, height } = useWindowDimensions();
  const [old, setOld] = useState<Old | null>(null);
  const progress = useSharedValue(0);
  const ready = useSharedValue(false);
  const waited = useSharedValue(0);
  const calm = useSharedValue(0);
  const setTheme = useSettings((s) => s.setTheme);
  const reduced = useReducedMotion();

  const finish = useCallback(() => {
    setOld(null);
    busy.current = false;
  }, []);

  const change = useCallback(async (next: ThemeMode, from?: Point) => {
    if (busy.current || next === useSettings.getState().theme) return;
    if (reduced) { setTheme(next); return; }
    busy.current = true;
    const image = await makeImageFromView(root as unknown as Parameters<typeof makeImageFromView>[0]).catch(() => null);
    if (!image) {
      setTheme(next);
      busy.current = false;
      return;
    }
    progress.set(0);
    waited.set(0);
    calm.set(0);
    setOld({ image, next, from: from ?? { x: width, y: 0 } });
  }, [calm, progress, reduced, setTheme, waited, width]);

  // Redrawing every screen in the new colours takes a moment. The circle waits for it, or it would skip.
  const settling = useFrameCallback(({ timeSincePreviousFrame: gap }) => {
    if (!ready.get()) return;
    waited.set(waited.get() + (gap ?? 0));
    calm.set(gap !== null && gap < 25 ? calm.get() + 1 : 0);
    if (calm.get() < 3 && waited.get() < 900) return;
    ready.set(false);
    progress.set(withTiming(1, REVEAL, () => scheduleOnRN(finish)));
  }, false);
  const watch = settling.setActive;

  // Once the picture covers the screen, the theme changes under it and the circle opens.
  useEffect(() => {
    if (!old) return;
    let live = true;
    (async () => {
      await nextFrame(); await nextFrame(); await nextFrame();
      if (!live) return;
      setTheme(old.next);
      await nextFrame(); await nextFrame();
      if (!live) return;
      ready.set(true);
      watch(true);
    })();
    return () => { live = false; watch(false); };
  }, [old, ready, setTheme, watch]);

  return (
    <SwitchTheme.Provider value={change}>
      <View ref={root} collapsable={false} style={styles.fill}>{children}</View>
      {old ? (
        <View style={StyleSheet.absoluteFill}>
          <Burst {...old} width={width} height={height} progress={progress} />
        </View>
      ) : null}
    </SwitchTheme.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
