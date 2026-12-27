import { createContext, use, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useStage } from '@/hooks/useStage';
import { display } from '@/theme/palette';
import { colors } from '@/theme/theme';

const STEPS = 3;
/** Side margin of every onboarding screen, inside the safe area. */
export const MARGIN = 24;
const GAP = 20;
const PAD = 12;
/** Below this height the picture stops shrinking and the text scrolls. */
const MIN_ART = 110;
/** Height clear of the system bars below which type gets smaller: upright, and side by side. */
const SHORT = 660;
const SHORT_WIDE = 480;

/** Whether the frame around it is short. The type inside follows. */
const Compact = createContext(false);
export const useCompact = () => use(Compact);

/** Whether picture and text go side by side: open foldables, tablets and phones on their side. */
export function useOnboardingStage() {
  const stage = useStage();
  const { w, h } = stage.box;
  return { ...stage, wide: w >= 600 && w > h * 0.85 };
}

/** How far along the onboarding is. `at` counts from 1. */
export function StepDashes({ at }: { at: number }) {
  return (
    <View accessible accessibilityLabel={`Step ${at} of ${STEPS}`} style={styles.dashes}>
      {Array.from({ length: STEPS }, (_, i) => <View key={i} style={[styles.dash, i < at && styles.dashOn]} />)}
    </View>
  );
}

export function OnboardingTitle({ children }: { children: ReactNode }) {
  const compact = useCompact();
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[styles.title, compact && styles.titleCompact]}>{children}</Text>;
}

export function OnboardingText({ children }: { children: ReactNode }) {
  const compact = useCompact();
  return <Text maxFontSizeMultiplier={1.5} style={[styles.text, compact && styles.textCompact]}>{children}</Text>;
}

/** `quiet` is for the second choice on a screen. */
export function OnboardingButton({ label, onPress, quiet }: { label: string; onPress: () => void; quiet?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, quiet && styles.quiet, pressed && { opacity: 0.75 }]}>
      <Text maxFontSizeMultiplier={1.4} style={[styles.buttonText, quiet && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Layout of an onboarding screen: steps on top, a picture, text, and the buttons in reach at the
 * bottom. Side by side where there is room. `art` gets the space it may fill.
 */
export function OnboardingFrame({ step, art, children, footer }: {
  step: number; art: (space: { width: number; height: number }) => ReactNode; children: ReactNode; footer: ReactNode;
}) {
  const { box, edge, height, width, wide } = useOnboardingStage();
  // Text comes first: the picture takes what the words leave free, so short screens never cut them off.
  const [column, setColumn] = useState(0);
  const [text, setText] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const compact = box.h < (wide ? SHORT_WIDE : SHORT);
  const measured = wide || (column > 0 && text > 0);
  const left = measured ? Math.max(MIN_ART, column - text - GAP - PAD * 2) : Infinity;
  const overflows = text + PAD * 2 + (wide ? 0 : MIN_ART + GAP) > column + 2;
  const inner = box.w - MARGIN * 2;
  const top = edge.top + 24;
  const space = wide
    ? { width: Math.min(inner * 0.48, 560), height: height - top - edge.bottom }
    : { width: Math.min(inner, 480), height: Math.min(box.h * 0.42, inner * 1.05, 460, left) };
  const words = (
    <View onLayout={(e) => setText(e.nativeEvent.layout.height)} style={[styles.words, compact && { gap: 10 }]}>{children}</View>
  );
  return (
    <Compact value={compact}>
      <View style={styles.root}>
        <View style={[styles.steps, { top: edge.top, width }]}><StepDashes at={step} /></View>
        <View
          style={[
            styles.body, wide && styles.side,
            {
              paddingTop: top, paddingBottom: edge.bottom,
              paddingLeft: box.x + MARGIN, paddingRight: width - box.x - box.w + MARGIN,
            },
          ]}>
          {wide ? <View style={[styles.art, space]}>{art(space)}</View> : null}
          <View style={styles.column}>
            <View style={styles.scroller}>
              <ScrollView
                alwaysBounceVertical={false}
                onScroll={({ nativeEvent: e }) => setAtEnd(e.contentOffset.y + e.layoutMeasurement.height >= e.contentSize.height - 8)}
                scrollEventThrottle={64}
                onLayout={(e) => setColumn(e.nativeEvent.layout.height)}
                style={{ opacity: measured ? 1 : 0 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.scroll, wide && styles.scrollWide]}>
                {wide ? null : <View style={[styles.art, space]}>{art(space)}</View>}
                {words}
              </ScrollView>
              {/* Large text can still run longer than the screen: fade it out so it reads as scrollable. */}
              {measured && overflows && !atEnd ? <View style={styles.more} /> : null}
            </View>
            <View style={styles.footer}>{footer}</View>
          </View>
        </View>
      </View>
    </Compact>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  steps: { position: 'absolute', left: 0, zIndex: 1 },
  dashes: { flexDirection: 'row', gap: 7, justifyContent: 'center', paddingVertical: 6 },
  dash: { width: 30, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.26)' },
  dashOn: { backgroundColor: '#FFFFFF' },
  body: { flex: 1 },
  side: { flexDirection: 'row', gap: 40, justifyContent: 'center' },
  art: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  column: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', height: '100%' },
  scroller: { flex: 1 },
  more: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, pointerEvents: 'none',
    backgroundImage: `linear-gradient(to bottom, ${colors.bg}00, ${colors.bg})`,
  },
  scroll: { flexGrow: 1, justifyContent: 'space-evenly', gap: GAP, paddingVertical: PAD },
  scrollWide: { justifyContent: 'center' },
  words: { gap: 14 },
  footer: { gap: 10, paddingTop: 10 },
  title: { color: colors.text, fontFamily: display, fontSize: 38, lineHeight: 43, letterSpacing: -0.6 },
  titleCompact: { fontSize: 32, lineHeight: 36 },
  textCompact: { fontSize: 16, lineHeight: 22 },
  text: { color: 'rgba(255,255,255,0.68)', fontSize: 17, lineHeight: 25 },
  button: { minHeight: 56, borderRadius: 28, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  quiet: { backgroundColor: 'transparent' },
  buttonText: { color: '#000000', fontSize: 17, fontWeight: '700' },
});
