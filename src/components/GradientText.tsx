import { useEffect } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle, useSharedValue, withRepeat, withTiming, Easing,
} from 'react-native-reanimated';

/** Orange -> green gradient serif text, colours slowly travelling like the video. */
export function GradientText({
  text, style, animate = true,
}: {
  text: string; style?: TextStyle; animate?: boolean;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (animate) {
      t.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.ease) }), -1, true);
    }
  }, [animate, t]);

  const chars = text.split('');
  return (
    <View style={styles.row}>
      {chars.map((ch, i) => (
        <GradientChar key={i} ch={ch} index={i} total={chars.length} t={t} style={style} />
      ))}
    </View>
  );
}

function GradientChar({
  ch, index, total, t, style,
}: {
  ch: string; index: number; total: number;
  t: SharedValue<number>; style?: TextStyle;
}) {
  const anim = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, index / Math.max(1, total - 1) + (t.value - 0.5) * 0.35));
    const r = Math.round(245 + (30 - 245) * p);
    const g = Math.round(166 + (215 - 166) * p);
    const b = Math.round(35 + (96 - 35) * p);
    return { color: `rgb(${r},${g},${b})` };
  });
  return <Animated.Text style={[style, anim]}>{ch === ' ' ? ' ' : ch}</Animated.Text>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
});
