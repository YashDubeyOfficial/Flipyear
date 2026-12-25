/* eslint-disable react-hooks/immutability -- Reanimated shared values are mutable by design */
import * as Haptics from 'expo-haptics';
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue,
  withDecay, withSpring, type SharedValue,
} from 'react-native-reanimated';

import { serif } from '@/lib/theme';

/**
 * Protractor wheel, measured from the recording frames:
 * a huge circle whose centre sits off-screen left. Labels (year / date)
 * ride the INNER ring, photo cards ride the OUTER ring, both tilting
 * along the tangent. ▶ is fixed at the selected position.
 */
export const STEP_DEG = 18;

export type WheelItem = {
  key: string;
  label: string;
  sublabel?: string;
  card: ReactNode;
};

function Tick({
  index, scroll, radius, centerX, centerY,
}: {
  index: number; scroll: SharedValue<number>;
  radius: number; centerX: number; centerY: number;
}) {
  const style = useAnimatedStyle(() => {
    const d = index / 5 - scroll.value; // a tick every 3 degrees
    const angle = (d * STEP_DEG * Math.PI) / 180;
    const ad = Math.abs(d);
    return {
      opacity: 0,
      transform: [
        { translateX: centerX + radius * Math.cos(angle) },
        { translateY: centerY + radius * Math.sin(angle) },
        { rotateZ: `${d * STEP_DEG + 90}deg` },
      ],
    };
  });
  return <Animated.View style={[styles.tick, index % 5 === 0 && styles.tickMajor, style]} />;
}

function WheelEntry({
  item, index, scroll, radius, labelRadius, centerX, centerY, cardW, cardH, onPress, labelColor,
}: {
  item: WheelItem; index: number; scroll: SharedValue<number>;
  radius: number; labelRadius: number; centerX: number; centerY: number;
  cardW: number; cardH: number; onPress: (index: number) => void; labelColor: string;
}) {
  const cardStyle = useAnimatedStyle(() => {
    const d = index - scroll.value;
    const angle = (d * STEP_DEG * Math.PI) / 180;
    const ad = Math.abs(d);
    return {
      opacity: ad > 3.4 ? 0 : 1,
      zIndex: 50 - Math.round(ad * 10),
      transform: [
        { translateX: centerX + radius * Math.cos(angle) - cardW / 2 },
        { translateY: centerY + radius * Math.sin(angle) - cardH / 2 },
        { rotateZ: `${d * STEP_DEG * 0.95}deg` },
        { scale: 0.92 + Math.min(0.08, ad * 0.04) },
      ],
    };
  });
  const labelStyle = useAnimatedStyle(() => {
    const d = index - scroll.value;
    const angle = (d * STEP_DEG * Math.PI) / 180;
    const ad = Math.abs(d);
    return {
      opacity: ad > 3.4 ? 0 : 1 - Math.max(0, ad - 0.2) * 0.38,
      transform: [
        { translateX: centerX + labelRadius * Math.cos(angle) - 70 },
        { translateY: centerY + labelRadius * Math.sin(angle) - 26 },
        { rotateZ: `${d * STEP_DEG * 0.95}deg` },
        { scale: 1 - Math.min(0.18, ad * 0.07) },
      ],
    };
  });

  return (
    <>
      <Animated.View style={[styles.labelWrap, labelStyle]} pointerEvents="none">
        <Text style={[styles.label, { color: labelColor }]} numberOfLines={1} adjustsFontSizeToFit>{item.label}</Text>
        {item.sublabel ? <Text style={[styles.sublabel, { color: labelColor }]}>{item.sublabel}</Text> : null}
      </Animated.View>
      <Animated.View style={[styles.cardWrap, { width: cardW, height: cardH }, cardStyle]}>
        <Pressable style={{ flex: 1 }} onPress={() => onPress(index)}>
          {item.card}
        </Pressable>
      </Animated.View>
    </>
  );
}

export function ProtractorWheel({
  items, cardW, cardH, initialIndex = 0, onSelect, onPressSelected, labelColor = '#FFFFFF',
}: {
  items: WheelItem[];
  labelColor?: string;
  cardW: number;
  cardH: number;
  initialIndex?: number;
  onSelect?: (index: number) => void;
  onPressSelected?: (index: number) => void;
}) {
  const { width, height } = useWindowDimensions();
  const scroll = useSharedValue(initialIndex);
  const startScroll = useSharedValue(initialIndex);
  const [selected, setSelected] = useState(initialIndex);
  const lastTick = useRef(initialIndex);
  const maxIndex = Math.max(0, items.length - 1);

  const handleSelect = (idx: number) => {
    const clamped = Math.max(0, Math.min(maxIndex, idx));
    if (clamped !== lastTick.current) {
      lastTick.current = clamped;
      setSelected(clamped);
      onSelect?.(clamped);
      Haptics.selectionAsync();
    }
  };
  useAnimatedReaction(
    () => Math.round(scroll.value),
    (idx) => { runOnJS(handleSelect)(idx); },
  );

  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8]).failOffsetX([-20, 20])
    .onBegin(() => { startScroll.value = scroll.value; })
    .onUpdate((e) => {
      const raw = startScroll.value - e.translationY / (height * 0.24);
      scroll.value =
        raw < 0 ? raw * 0.32 : raw > maxIndex ? maxIndex + (raw - maxIndex) * 0.32 : raw;
    })
    .onEnd((e) => {
      const velocity = -e.velocityY / (height * 0.24);
      const target = Math.max(0, Math.min(maxIndex, Math.round(scroll.value + velocity * 0.32)));
      scroll.value = withSpring(target, { damping: 30, stiffness: 150, mass: 0.9, velocity });
    });

  // Measured geometry: selected card centre ≈ 67% width, 52% height.
  const landscape = width > height;
  const radius = landscape ? height * 1.55 : height * 1.02;
  const centerX = (landscape ? width * 0.64 : width * 0.67) - radius;
  const centerY = height * 0.52;
  const labelRadius = radius - (landscape ? width * 0.34 : width * 0.42);

  const windowItems = items
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => Math.abs(index - selected) <= 4);
  const tickBase = Math.floor((selected - 4) * 5);

  const onPress = (index: number) => {
    if (index === Math.round(scroll.value)) onPressSelected?.(index);
    else scroll.value = withSpring(index, { damping: 26, stiffness: 180 });
  };

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        {/* faint protractor ring through the labels */}
        <View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: labelRadius * 2, height: labelRadius * 2,
              borderRadius: labelRadius,
              left: centerX - labelRadius, top: centerY - labelRadius,
            },
          ]}
        />
        {Array.from({ length: 41 }, (_, i) => (
          <Tick
            key={tickBase + i}
            index={tickBase + i}
            scroll={scroll}
            radius={labelRadius + width * 0.16}
            centerX={centerX}
            centerY={centerY}
          />
        ))}
        {windowItems.map(({ item, index }) => (
          <WheelEntry
            key={item.key}
            item={item}
            index={index}
            scroll={scroll}
            radius={radius}
            labelRadius={labelRadius}
            centerX={centerX}
            centerY={centerY}
            cardW={cardW}
            cardH={cardH}
            onPress={onPress}
            labelColor={labelColor}
          />
        ))}
        <Text style={[styles.marker, { top: centerY - 13 }]}>▶</Text>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  ring: {
    position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0)',
  },
  tick: {
    position: 'absolute', left: 0, top: 0, width: 1.5, height: 7,
    borderRadius: 1, backgroundColor: '#FFFFFF',
  },
  tickMajor: { height: 13, width: 2 },
  labelWrap: { position: 'absolute', width: 140, alignItems: 'center' },
  label: { color: '#FFFFFF', fontFamily: serif, fontSize: 37, fontWeight: '700', letterSpacing: -0.5 },
  sublabel: { color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 2 },
  cardWrap: { position: 'absolute', left: 0, top: 0 },
  marker: { position: 'absolute', left: 16, color: '#FFFFFF', fontSize: 19 },
});
