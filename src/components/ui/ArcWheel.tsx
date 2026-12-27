import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/ui/Chrome';
import type { Stage } from '@/hooks/useStage';

/**
 * Two concentric arcs whose shared centre sits far off the left edge.
 * Cards ride the outer arc and labels the inner one. Radii are fractions of the
 * stage unit; the steps leave clear space between neighbouring cards.
 */
const CARD_STEP = 20.6;
const CARD_RADIUS = 1.95;
const LABEL_STEP = 16.1;
const LABEL_RADIUS = 1.515;
const LABEL_X = 0.283;
/** Vertical distance between neighbouring cards. */
const STEP_Y = 0.69;
const RAD = Math.PI / 180;
const VISIBLE = 3;
const SNAP = { damping: 27, stiffness: 180, mass: 1 };

export type ArcItem = {
  key: string;
  label: string;
  sublabel?: string;
  width: number;
  height: number;
};

type EntryProps = {
  item: ArcItem; index: number; stage: Stage; cardX: number; labelColor: string;
  scroll: SharedValue<number>; spread?: SharedValue<number>;
  hidden: boolean; onPress: (index: number) => void; children: ReactNode;
};

function Entry({
  item, index, stage, cardX, labelColor, scroll, spread, hidden, onPress, children,
}: EntryProps) {
  const { unit: u, originX, centerY } = stage;
  const { width, height } = item;
  // Entries glide to a new slot when a neighbour is removed or restored.
  const slot = useSharedValue(index);
  const shown = useSharedValue(0);
  useEffect(() => { slot.set(withSpring(index, SNAP)); }, [index, slot]);
  useEffect(() => { shown.set(withTiming(1, { duration: 200 })); }, [shown]);

  const cardStyle = useAnimatedStyle(() => {
    const open = spread ? spread.get() : 0;
    const d = (slot.get() - scroll.get()) * (1 + open * 0.55);
    const a = d * CARD_STEP * RAD;
    return {
      opacity: Math.abs(d) > VISIBLE ? 0 : shown.get() * (1 - open),
      transform: [
        { translateX: originX + (cardX - CARD_RADIUS + CARD_RADIUS * Math.cos(a)) * u - width / 2 },
        { translateY: centerY + CARD_RADIUS * Math.sin(a) * u - height / 2 },
        { rotateZ: `${d * CARD_STEP}deg` },
      ],
    };
  });

  const labelStyle = useAnimatedStyle(() => {
    const open = spread ? spread.get() : 0;
    const d = slot.get() - scroll.get();
    const far = Math.abs(d);
    const a = d * LABEL_STEP * RAD;
    const dim = Math.max(0.12, 1 - far * 0.34);
    return {
      opacity: shown.get() * dim * (1 - open * Math.min(1, far * 2)),
      transform: [
        { translateX: originX + (LABEL_X - LABEL_RADIUS + LABEL_RADIUS * Math.cos(a)) * u - u * 0.2 },
        { translateY: centerY + LABEL_RADIUS * Math.sin(a) * u - u * 0.1 },
        { rotateZ: `${d * LABEL_STEP}deg` },
        { scale: 1 - Math.min(0.16, far * 0.1) },
      ],
    };
  });
  // Neighbouring labels fall out of focus.
  const sharpStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(0.75, Math.abs(slot.get() - scroll.get()) * 0.38),
  }));
  const blurStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.abs(slot.get() - scroll.get()) * 0.7),
  }));

  const font = { color: labelColor, fontSize: u * (item.label.length > 5 ? 0.082 : 0.094) };
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.label, { width: u * 0.4, height: u * 0.2 }, labelStyle]}>
        <View>
          <Animated.Text allowFontScaling={false} style={[styles.labelText, font, sharpStyle]}>
            {item.label}
          </Animated.Text>
          <Animated.Text
            allowFontScaling={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={[
              styles.labelText, styles.blur, font,
              { color: `${labelColor}30`, textShadowColor: labelColor, textShadowRadius: u * 0.012 },
              blurStyle,
            ]}>
            {item.label}
          </Animated.Text>
        </View>
        {item.sublabel ? (
          <Text allowFontScaling={false} style={[styles.sub, { color: labelColor, fontSize: u * 0.033 }]}>
            {item.sublabel}
          </Text>
        ) : null}
      </Animated.View>
      <Animated.View style={[styles.card, { width, height }, cardStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.label} ${item.sublabel ?? ''}`}
          style={{ flex: 1, opacity: hidden ? 0 : 1 }}
          onPress={() => onPress(index)}>
          {children}
        </Pressable>
      </Animated.View>
    </>
  );
}

export function ArcWheel({
  items, stage, cardX, labelColor = '#FFFFFF', bg, fadeTop = stage.insets.top + 26, fadeBottom = 0, spread, hiddenKey, locked = false, initial = 0,
  onSelect, onPressSelected, renderCard,
}: {
  items: ArcItem[];
  stage: Stage;
  /** Centre of the selected card, as a fraction of the unit. */
  cardX: number;
  labelColor?: string;
  /** Colour the cards fade into at the top and bottom edges. */
  bg: string;
  fadeTop?: number;
  fadeBottom?: number;
  /** 0..1, pushes the neighbours away while a stack is fanned out. */
  spread?: SharedValue<number>;
  hiddenKey?: string;
  locked?: boolean;
  /** Card in the middle at first. */
  initial?: number;
  onSelect?: (index: number) => void;
  onPressSelected?: (index: number) => void;
  renderCard: (index: number, active: boolean) => ReactNode;
}) {
  const scroll = useSharedValue(initial);
  /** Where the drag began, or null between drags. The first move sets it, because onStart can arrive after that move. */
  const start = useSharedValue<number | null>(null);
  const [selected, setSelected] = useState(initial);
  const max = Math.max(0, items.length - 1);
  const step = stage.unit * STEP_Y;

  const select = (index: number) => {
    setSelected(index);
    onSelect?.(index);
    Haptics.selectionAsync();
  };
  useAnimatedReaction(
    () => Math.max(0, Math.min(max, Math.round(scroll.get()))),
    (index, previous) => {
      if (previous !== null && index !== previous) scheduleOnRN(select, index);
    },
  );
  useEffect(() => {
    if (scroll.get() > max) scroll.set(withSpring(max, SNAP));
  }, [max, scroll]);

  const pan = Gesture.Pan()
    .enabled(!locked)
    .activeOffsetY([-8, 8])
    .failOffsetX([-18, 18])
    .onUpdate((e) => {
      const began = start.get() ?? scroll.get();
      if (start.get() === null) start.set(began);
      const raw = began - e.translationY / step;
      scroll.set(raw < 0 ? raw * 0.3 : raw > max ? max + (raw - max) * 0.3 : raw);
    })
    .onEnd((e) => {
      const velocity = -e.velocityY / step;
      const target = Math.max(0, Math.min(max, Math.round(scroll.get() + velocity * 0.22)));
      scroll.set(withSpring(target, { ...SNAP, velocity }));
    })
    .onFinalize(() => { start.set(null); });

  const press = (index: number) => {
    if (locked) return;
    if (index === selected) onPressSelected?.(index);
    else scroll.set(withSpring(index, SNAP));
  };

  const current = Math.min(selected, max);
  const mark = stage.unit * 0.052;
  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        {items.map((item, index) =>
          Math.abs(index - current) > VISIBLE + 1 ? null : (
            <Entry
              key={item.key}
              item={item}
              index={index}
              stage={stage}
              cardX={cardX}
              labelColor={labelColor}
              scroll={scroll}
              spread={spread}
              hidden={item.key === hiddenKey}
              onPress={press}>
              {renderCard(index, index === current)}
            </Entry>
          ),
        )}
        <View
          pointerEvents="none"
          style={[styles.edge, { top: 0, height: fadeTop, backgroundImage: `linear-gradient(180deg, ${bg} 0%, ${bg}D9 45%, ${bg}00 100%)` }]}
        />
        {fadeBottom ? (
          <View
            pointerEvents="none"
            style={[styles.edge, { bottom: 0, height: fadeBottom, backgroundImage: `linear-gradient(0deg, ${bg} 0%, ${bg}E6 45%, ${bg}00 100%)` }]}
          />
        ) : null}
        {hiddenKey ? null : (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: stage.originX + stage.unit * 0.065, top: stage.centerY - mark / 2 }}>
            <Icon name="play" size={mark} color={labelColor} />
          </View>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  labelText: { fontWeight: '700', includeFontPadding: false, textAlign: 'center' },
  blur: { position: 'absolute', left: 0, right: 0, top: 0, textShadowOffset: { width: 0, height: 0 } },
  sub: { opacity: 0.55, marginTop: 1, fontWeight: '500' },
  card: { position: 'absolute', left: 0, top: 0 },
  edge: { position: 'absolute', left: 0, right: 0 },
});
