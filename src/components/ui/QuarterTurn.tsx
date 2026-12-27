import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/**
 * Turns its contents a quarter to the right when `on`, for a phone held on its side. The app itself
 * stays upright, so nothing around it moves. Contents use `useStage(on)` for their measurements.
 */
export function QuarterTurn({ on, children }: { on: boolean; children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const turn = useSharedValue(on ? 1 : 0);
  useEffect(() => { turn.set(withTiming(on ? 1 : 0, { duration: 420, easing: Easing.inOut(Easing.cubic) })); }, [on, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotateZ: `${turn.get() * 90}deg` }] }));
  const [w, h] = on ? [height, width] : [width, height];
  return (
    <View style={styles.clip}>
      <Animated.View style={[styles.box, { width: w, height: h, left: (width - w) / 2, top: (height - h) / 2 }, style]}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  box: { position: 'absolute' },
});
