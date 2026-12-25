import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MONTHS, useLibrary } from '@/lib/media';
import { hp, wp } from '@/lib/responsive';
import { colors, serif } from '@/lib/theme';

const TEMPLATES = ['Original', 'Timeline', 'Calendar Journal', 'Big Shots', 'Film Collage'] as const;

/** V1–V7 — template picker with Vertical/Horizontal toggle.
 *  Export encoder is the phase-2 spike in trd.md §7; preview is live here. */
export default function Create() {
  const { year: yearParam } = useLocalSearchParams<{ year: string }>();
  const year = Number(yearParam) || new Date().getFullYear();
  const { years } = useLibrary();
  const [template, setTemplate] = useState<(typeof TEMPLATES)[number]>('Original');
  const [horizontal, setHorizontal] = useState(false);
  const [monthIdx, setMonthIdx] = useState(0);

  const group = years.find((y) => y.year === year);
  const monthAssets = useMemo(
    () => Array.from({ length: 12 }, (_, i) => group?.months.get(i + 1) ?? []),
    [group],
  );
  const months = monthAssets.map((a, i) => (a.length ? i : -1)).filter((i) => i >= 0);

  useEffect(() => {
    if (!months.length) return;
    const t = setInterval(() => setMonthIdx((i) => (i + 1) % months.length), 1400);
    return () => clearInterval(t);
  }, [months.length]);

  const flip = useSharedValue(0);
  useEffect(() => {
    flip.value = 0;
    flip.value = withRepeat(withTiming(1, { duration: 1400 }), -1, false);
  }, [flip, monthIdx]);
  const pageStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${-18 + flip.value * 18}deg` }],
  }));

  const month = months[monthIdx] ?? 0;
  const collage = (monthAssets[month] ?? []).slice(0, 12);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.head}>
        <Pressable style={styles.pill} onPress={() => router.back()}>
          <Text style={styles.pillText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>{template}</Text>
        <Pressable style={styles.offer} onPress={() => router.push('/paywall')}>
          <Text style={styles.offerText}>Pro Offer</Text>
        </Pressable>
      </View>

      <View style={styles.stage}>
        <Animated.View
          style={[
            styles.preview,
            horizontal ? styles.previewH : styles.previewV,
            pageStyle,
            template === 'Film Collage' && styles.film,
          ]}>
          <Text style={[styles.previewMonth, template === 'Film Collage' && { color: '#fff' }]}>
            {template === 'Big Shots' ? `${year}/${String(month + 1).padStart(2, '0')}` : MONTHS[month]}
          </Text>
          <View style={styles.collage}>
            {collage.map((a) => (
              <Image
                key={a.id}
                source={{ uri: a.id }}
                style={[styles.thumb, template === 'Film Collage' && { opacity: 0.85 }]}
                contentFit="cover"
              />
            ))}
          </View>
          {template === 'Timeline' ? <View style={styles.timelineLine} /> : null}
        </Animated.View>
      </View>

      <View style={styles.toggle}>
        {(['Vertical', 'Horizontal'] as const).map((label) => {
          const active = horizontal === (label === 'Horizontal');
          return (
            <Pressable
              key={label}
              style={[styles.toggleBtn, active && styles.toggleOn]}
              onPress={() => setHorizontal(label === 'Horizontal')}>
              <Text style={[styles.toggleText, active && { color: '#000' }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {TEMPLATES.map((t) => (
          <Pressable
            key={t}
            style={[styles.templateChip, template === t && styles.templateOn]}
            onPress={() => setTemplate(t)}>
            <Text style={[styles.templateText, template === t && { color: '#000' }]}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Pressable
        style={styles.cta}
        onPress={() =>
          Alert.alert(
            'Export coming next',
            'Template preview is live. MP4 export is the encoder spike in trd.md §7 — next build step.',
          )
        }>
        <Text style={styles.ctaText}>{template === 'Original' ? 'Create Video' : 'Use This Style'}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: wp(5), gap: hp(2) },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.text, fontFamily: serif, fontSize: 20 },
  pill: { backgroundColor: colors.pill, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  pillText: { color: colors.text, fontWeight: '700' },
  offer: { backgroundColor: colors.pill, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  offerText: { color: '#FFD60A', fontWeight: '700', fontSize: 12 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  preview: { backgroundColor: '#FBF8F1', borderRadius: 16, padding: 14, overflow: 'hidden' },
  previewV: { width: wp(60), height: hp(46) },
  previewH: { width: wp(85), height: hp(28) },
  film: { backgroundColor: '#111' },
  previewMonth: { fontFamily: serif, fontSize: 28, color: '#7A2E4D', marginBottom: 8 },
  collage: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  thumb: { width: '23%', aspectRatio: 1, borderRadius: 4 },
  timelineLine: {
    position: 'absolute', left: 10, right: 10, top: '55%', height: 2,
    backgroundColor: 'rgba(255,255,255,0.8)', transform: [{ rotateZ: '-4deg' }],
  },
  toggle: {
    flexDirection: 'row', alignSelf: 'center', backgroundColor: colors.pill,
    borderRadius: 999, padding: 4,
  },
  toggleBtn: { borderRadius: 999, paddingHorizontal: 20, paddingVertical: 9 },
  toggleOn: { backgroundColor: '#fff' },
  toggleText: { color: colors.text, fontWeight: '600' },
  strip: { gap: 10, paddingVertical: 4 },
  templateChip: { backgroundColor: colors.panel, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 },
  templateOn: { backgroundColor: '#fff' },
  templateText: { color: colors.text, fontWeight: '600' },
  cta: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  ctaText: { color: '#000', fontWeight: '700', fontSize: 16 },
});
