import {
  Canvas, Group, Image, Skia, makeImageFromView, type SkImage,
} from '@shopify/react-native-skia';
import {
  createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode,
} from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useSettings, type ThemeMode } from '@/lib/settings';

/** Measured frame by frame from the reference video: same curve both ways, half a second. */
const REVEAL = { duration: 500, easing: Easing.bezier(0.42, 0, 0.58, 1) };

const SwitchTheme = createContext<(mode: ThemeMode) => void>(() => {});
export const useSwitchTheme = () => useContext(SwitchTheme);

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

/**
 * Changes the theme with a circle that grows from the top right corner. A picture of the old
 * theme lies on top and the circle is cut out of it, so the live new theme shows through.
 */
export function ThemeReveal({ children }: { children: ReactNode }) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const busy = useRef(false);
  const { width, height } = useWindowDimensions();
  const [old, setOld] = useState<{ image: SkImage; next: ThemeMode } | null>(null);
  const progress = useSharedValue(0);
  const setTheme = useSettings((s) => s.setTheme);
  const reduced = useReducedMotion();

  const finish = useCallback(() => {
    setOld(null);
    busy.current = false;
  }, []);

  const change = useCallback(async (next: ThemeMode) => {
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
    setOld({ image, next });
  }, [progress, reduced, setTheme]);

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
      progress.set(withTiming(1, REVEAL, () => scheduleOnRN(finish)));
    })();
    return () => { live = false; };
  }, [old, finish, progress, setTheme]);

  const hole = useDerivedValue(() =>
    Skia.Path.Circle(width, 0, Math.max(0.01, progress.get() * Math.hypot(width, height))));

  return (
    <SwitchTheme.Provider value={change}>
      <View ref={root} collapsable={false} style={styles.fill}>{children}</View>
      {old ? (
        <View style={StyleSheet.absoluteFill}>
          <Canvas style={styles.fill}>
            <Group clip={hole} invertClip>
              <Image image={old.image} x={0} y={0} width={width} height={height} fit="fill" />
            </Group>
          </Canvas>
        </View>
      ) : null}
    </SwitchTheme.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
