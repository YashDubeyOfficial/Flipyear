import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const BACK = { damping: 20, stiffness: 240 };

/**
 * Drag right to set aside.
 * `behind` holds the spare shots of a stack: a right drag moves only those,
 * so the starred shot stays where it is.
 */
export function SwipeCard({
  enabled, unit: u, exitDistance, radius, pull, resetKey, behind, children, onDelete,
}: {
  enabled: boolean; unit: number; exitDistance: number; radius: number;
  /** 0..1 while dragging right; drives the red screen edge. */
  pull: SharedValue<number>;
  resetKey: string | number;
  behind?: ReactNode; children: ReactNode;
  onDelete: () => void;
}) {
  const dx = useSharedValue(0);
  const threshold = u * 0.24;
  const hasBehind = !!behind;

  useEffect(() => { dx.set(0); }, [resetKey, dx]);
  useAnimatedReaction(
    () => (enabled ? Math.max(0, Math.min(1, dx.get() / threshold)) : -1),
    (value, previous) => { if (value >= 0 && value !== previous) pull.set(value); },
  );

  const buzz = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); };
  const remove = () => { pull.set(withTiming(0, { duration: 260 })); onDelete(); };

  const crossed = useSharedValue(false);
  const pan = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetX([-12, 12])
    .failOffsetY([-16, 16])
    .onUpdate((e) => {
      const x = e.translationX;
      dx.set(x < 0 ? x * 0.12 : x);
      const over = Math.abs(dx.get()) > threshold;
      if (over !== crossed.get()) {
        crossed.set(over);
        if (over) scheduleOnRN(buzz);
      }
    })
    .onEnd((e) => {
      crossed.set(false);
      const x = dx.get();
      if (x > threshold || (x > 20 && e.velocityX > 800)) {
        dx.set(withTiming(exitDistance, { duration: 230 }, (done) => { if (done) scheduleOnRN(remove); }));
      } else {
        dx.set(withSpring(0, { ...BACK, velocity: e.velocityX }));
      }
    });

  const move = (x: number) => {
    'worklet';
    return [{ translateX: x }, { rotateZ: `${(x / u) * 14}deg` }];
  };
  const frontStyle = useAnimatedStyle(() => ({ transform: move(hasBehind ? Math.min(0, dx.get()) : dx.get()) }));
  const behindStyle = useAnimatedStyle(() => ({ transform: move(dx.get()) }));
  const redStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(0.42, (dx.get() / threshold) * 0.42)) }));

  const red = <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.red, { borderRadius: radius }, redStyle]} />;
  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        {behind ? (
          <Animated.View style={[StyleSheet.absoluteFill, behindStyle]}>{behind}{red}</Animated.View>
        ) : null}
        <Animated.View style={[StyleSheet.absoluteFill, frontStyle]}>
          {children}
          {hasBehind ? null : red}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  red: { backgroundColor: '#FF3B30' },
});
