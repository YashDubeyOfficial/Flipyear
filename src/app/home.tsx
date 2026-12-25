import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtractorWheel } from '@/components/ProtractorWheel';
import { suggestedCandidates, useLibrary } from '@/lib/media';
import { themeColors, useSettings } from '@/lib/settings';
import { colors, serif } from '@/lib/theme';

/** Home — protractor wheel: years inner ring, year books outer ring. */
export default function Home() {
  const { status, years, assets, scan } = useLibrary();
  const { width, height } = useWindowDimensions();
  const [selected, setSelected] = useState(0);
  const theme = useSettings((st) => st.theme);

  useEffect(() => { if (status === 'idle') scan(); }, [status, scan]);

  const cardW = Math.min(width * 0.33, height * 0.36, 155);
  const items = useMemo(
    () =>
      years.map((g) => ({
        key: String(g.year),
        label: String(g.year),
        card: (
          <View style={styles.cardOuter}>
            <View style={[styles.edge, styles.edgeWhite]} />
            <View style={[styles.edge, styles.edgeGreen]} />
            <View style={styles.card}>
              <Image source={{ uri: g.cover.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <Text style={styles.cardYear} numberOfLines={1} adjustsFontSizeToFit>{g.year}</Text>
            </View>
          </View>
        ),
      })),
    [years],
  );

  if (status === 'scanning' || status === 'idle') {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.green} size="large" />
        <Text style={styles.muted}>Building your flipbooks…</Text>
      </SafeAreaView>
    );
  }

  const suggested = suggestedCandidates(assets);
  const suggestedYear = suggested[0]?.year ?? years[0]?.year;
  const suggestedMonth = suggested[0]?.month ?? 1;
  const selectedYear = years[Math.min(selected, Math.max(0, years.length - 1))]?.year;

  return (
    <View style={[styles.root, { backgroundColor: themeColors(theme).bg }]}>
      <ProtractorWheel
        labelColor={themeColors(theme).text}
        items={items}
        cardW={cardW}
        cardH={cardW * 1.22}
        onSelect={setSelected}
        onPressSelected={(i) => router.push(`/year/${years[i].year}`)}
      />
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.head} pointerEvents="box-none">
          <Pressable style={styles.offer} onPress={() => router.push('/paywall')}>
            <View style={styles.proBadge}><Text style={styles.proText}>Pro</Text></View>
            <Text style={styles.offerText}>Limited Offer</Text>
          </Pressable>
          <View style={styles.headRight}>
            <Pressable style={styles.circleBtn} onPress={() => router.push('/settings')}>
              <Text style={styles.circleIcon}>👤</Text>
            </Pressable>
            <Pressable
              style={styles.circleBtn}
              onPress={() => selectedYear && router.push(`/year/${selectedYear}`)}>
              <Text style={styles.circleYear}>
                {selectedYear ? `${String(selectedYear).slice(0, 2)}\n${String(selectedYear).slice(2)}` : ''}
              </Text>
            </Pressable>
          </View>
        </View>
        <Pressable
          style={styles.cleanPill}
          onPress={() =>
            suggestedYear &&
            router.push({ pathname: '/cleanup', params: { year: suggestedYear, month: suggestedMonth } })
          }>
          <Text style={styles.cleanText}>✦ Clean Up</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  center: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', gap: 16 },
  muted: { color: colors.muted },
  overlay: { flex: 1 },
  head: { flexDirection: 'row', justifyContent: 'center', paddingTop: 10 },
  offer: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(44,44,46,0.88)', borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.14)',
  },
  proBadge: { backgroundColor: '#E8C97A', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  proText: { fontSize: 11, fontWeight: '800', color: '#4A3800' },
  offerText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  headRight: { position: 'absolute', right: 16, top: 10, gap: 12 },
  circleBtn: {
    width: 52, height: 52, borderRadius: 999, backgroundColor: 'rgba(44,44,46,0.92)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.12)',
  },
  circleIcon: { fontSize: 19 },
  circleYear: { color: '#fff', fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 15 },
  cardOuter: { flex: 1 },
  card: {
    flex: 1, marginRight: 13, borderRadius: 26, overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 22, shadowOffset: { width: 0, height: 12 },
  },
  cardYear: {
    position: 'absolute', top: 10, left: 14, color: '#FFFFFF', fontFamily: serif,
    fontSize: 44, fontWeight: '800', letterSpacing: -1.5,
    textShadowColor: 'rgba(0,0,0,0.30)', textShadowRadius: 5,
  },
  edge: { position: 'absolute', top: 7, bottom: 7, borderRadius: 20 },
  edgeGreen: { right: 6, width: 15, backgroundColor: '#1ED760' },
  edgeWhite: { right: 0, width: 15, backgroundColor: '#F5F5F2' },
  cleanPill: {
    position: 'absolute', right: 20, bottom: 38,
    backgroundColor: 'rgba(44,44,46,0.92)', borderRadius: 999,
    paddingHorizontal: 22, paddingVertical: 15,
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.14)',
  },
  cleanText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
