import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { GlassButton, Icon } from '@/components/ui/Chrome';
import { BOOK_HEIGHT, BOOK_WIDTH, FLIP, YearBook } from '@/components/book/YearBook';
import { CREATE_VIDEO_ENABLED } from '@/lib/features';
import { MONTHS, MONTH_NAMES, useLibrary } from '@/lib/media';
import { yearColor } from '@/theme/palette';
import { compareAhead } from '@/lib/similar';
import { BUTTON, useStage } from '@/hooks/useStage';
import { useTheme } from '@/theme/themes';

/** Clear space between the book and the button rows. */
const GAP = 14;

export default function YearFlipbook() {
  const params = useLocalSearchParams<{ year: string; month?: string }>();
  const year = Number(params.year);
  const group = useLibrary((s) => s.years).find((y) => y.year === year);
  const { box, edge, width, height } = useStage();
  const c = useTheme();
  const [spread, setSpread] = useState(0);
  const [jumpOpen, setJumpOpen] = useState(false);

  const [firstMonth] = useState(() => Number(params.month) || (group?.months.size ? Math.min(...group.months.keys()) : 1));

  // The cover swings open, then one turn shows the first month with photos. For that turn
  // the cover lies right before the month; afterwards it goes back to its place in front.
  const [coverSlot, setCoverSlot] = useState(firstMonth - 1);
  const [goal, setGoal] = useState<number | null>(null);
  const progress = useSharedValue(coverSlot - 0.92);
  const chrome = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withSequence(
        withTiming(coverSlot, { duration: 420, easing: Easing.out(Easing.cubic) }),
        withDelay(260, withSpring(firstMonth, FLIP)),
      ),
    );
    chrome.set(withDelay(360, withTiming(1, { duration: 260 })));
    // Plays once when the book opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const chromeStyle = useAnimatedStyle(() => ({ opacity: chrome.get() }));

  // Short windows put the title in the header row, so the book keeps its size.
  const compact = box.h < 700;
  const head = edge.top + BUTTON + GAP;
  const foot = edge.bottom + (compact ? 0 : 24) + BUTTON + GAP;
  const room = height - head - foot - (compact ? 0 : 64);
  const b = Math.min((box.w - 16) / BOOK_WIDTH, room / BOOK_HEIGHT, 1100);
  const month = Math.max(1, spread);

  // Similar shots of the month on show are found now, so its cleanup opens without a wait.
  const shown = group?.months.get(spread);
  useEffect(() => (shown ? compareAhead(shown) : undefined), [shown]);

  const jump = (m: number) => {
    setJumpOpen(false);
    if (m === goal) progress.set(withSpring(m, FLIP)); // A drag interrupted the way there.
    else if (m !== spread) setGoal(m);
  };
  // Runs once the pages on the way are mounted.
  useEffect(() => { if (goal !== null) progress.set(withSpring(goal, FLIP)); }, [goal, progress]);
  // Swapped once the first month has landed on top of the cover, so it can't be seen.
  useAnimatedReaction(
    () => coverSlot > 0 && progress.get() > coverSlot + 0.985,
    (landed) => { if (landed) scheduleOnRN(setCoverSlot, 0); },
  );
  const onSpread = (s: number) => {
    setSpread(coverSlot > 0 && s === coverSlot ? 0 : s);
    if (s === goal) setGoal(null);
  };

  return (
    <View style={[styles.root, { backgroundColor: c.desk }]}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: `linear-gradient(140deg, ${yearColor(year)}66 0%, ${yearColor(year)}2E 34%, ${c.desk}00 66%)` },
        ]}
      />
      <View
        style={{
          position: 'absolute', left: box.x, width: box.w,
          top: compact ? head : 0,
          height: compact ? height - head - foot : height * 1.05,
        }}>
        <YearBook year={year} months={group?.months} b={b} progress={progress} coverSlot={coverSlot} goal={goal} onSpread={onSpread} />
      </View>

      <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, chromeStyle]}>
        <View
          pointerEvents="none"
          style={[
            styles.title,
            { left: box.x, width: box.w, top: compact ? edge.top + 11 : height * 0.525 - b * 0.29 - Math.min(110, height * 0.115) },
          ]}>
          <Text allowFontScaling={false} style={[styles.titleText, { color: c.text }]}>My {year}</Text>
        </View>
        <View style={{ position: 'absolute', left: edge.left, top: edge.top }}>
          <GlassButton label="Back" onPress={() => router.back()}><Icon name="back" size={19} /></GlassButton>
        </View>
        {CREATE_VIDEO_ENABLED ? (
          <View style={{ position: 'absolute', right: edge.right, top: edge.top }}>
            <GlassButton label="Create a recap" onPress={() => router.push({ pathname: '/create', params: { year } })}>
              <Icon name="photos" size={22} />
            </GlassButton>
          </View>
        ) : null}
        <View pointerEvents="box-none" style={[styles.foot, { left: box.x, width: box.w, bottom: edge.bottom + (compact ? 0 : 24) }]}>
          <GlassButton label="Jump to a month" onPress={() => setJumpOpen(true)} style={{ width: 66 }}>
            <Icon name="more" size={20} />
          </GlassButton>
          <GlassButton
            label={`Clean up ${MONTH_NAMES[month - 1]}`}
            onPress={() => router.push({ pathname: '/cleanup', params: { year, month: spread || firstMonth } })}
            style={{ paddingHorizontal: 22 }}>
            <Icon name="sparkles" size={18} />
            <Text style={[styles.cleanText, { color: c.text }]}>Clean Up</Text>
            <Animated.Text key={spread} entering={FadeIn.duration(180)} exiting={FadeOut.duration(90)} style={[styles.cleanText, { color: c.text }]}>
              {spread ? MONTH_NAMES[month - 1] : 'Photos'}
            </Animated.Text>
          </GlassButton>
        </View>
      </Animated.View>

      <Modal
        visible={jumpOpen}
        transparent
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setJumpOpen(false)}>
        <Pressable accessible={false} style={[styles.sheetWrap, { paddingLeft: box.x, paddingRight: width - box.x - box.w }]} onPress={() => setJumpOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: c.sheet, marginBottom: foot }]}>
            {MONTHS.map((m, i) => (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityLabel={MONTH_NAMES[i]}
                onPress={() => jump(i + 1)}
                style={[styles.monthButton, spread === i + 1 && { backgroundColor: yearColor(year) }]}>
                <Text style={[styles.monthText, { color: spread === i + 1 ? '#FFFFFF' : c.text }, !group?.months.has(i + 1) && { opacity: 0.4 }]}>{m}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  title: { position: 'absolute', alignItems: 'center' },
  titleText: { fontSize: 25, fontWeight: '700' },
  foot: { position: 'absolute', flexDirection: 'row', justifyContent: 'center', gap: 12 },
  cleanText: { fontWeight: '600', fontSize: 16 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    width: 304, flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 14,
    borderRadius: 26,
  },
  monthButton: { width: 64.5, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  monthText: { fontWeight: '600', fontSize: 14 },
});
