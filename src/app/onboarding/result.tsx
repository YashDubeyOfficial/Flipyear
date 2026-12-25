import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatBytes, suggestedCandidates, sumBytes, useLibrary } from '@/lib/media';
import { GradientText } from '@/components/GradientText';
import { colors, serif } from '@/lib/theme';
import { hp, wp } from '@/lib/responsive';

/** O2 — "Your Flipbook / N photos and videos / You could free up X GB" */
export default function Result() {
  const { assets, years } = useLibrary();
  const latest = years[0];
  const freeUp = sumBytes(suggestedCandidates(assets));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.center}>
        <Text style={styles.title}>Your Flipbook</Text>
        <Text style={styles.sub}>{assets.length} photos and videos</Text>
        {latest ? (
          <View style={styles.book}>
            <Image source={{ uri: latest.cover.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <Text style={styles.year}>{latest.year}</Text>
            <View style={styles.edgeWhite} />
            <View style={styles.spine} />
          </View>
        ) : null}
        <Text style={styles.sub}>You could free up</Text>
        <GradientText text={formatBytes(freeUp)} style={styles.gb} />
        <Text style={styles.note}>Estimate from screenshots, recordings, bursts and long videos.</Text>
      </View>
      <Pressable style={styles.cta} onPress={() => router.replace('/onboarding/try')}>
        <Text style={styles.ctaText}>Continue</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: wp(6) },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  title: { color: colors.text, fontFamily: serif, fontSize: 40, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 16 },
  book: {
    width: 175, height: 235, borderRadius: 18, overflow: 'hidden',
    transform: [{ perspective: 800 }, { rotateY: '-14deg' }],
    marginVertical: hp(1.2),
  },
  spine: { position: 'absolute', right: 10, top: 4, bottom: 4, width: 14, borderRadius: 7, backgroundColor: '#1ED760' },
  edgeWhite: { position: 'absolute', right: 0, top: 8, bottom: 8, width: 14, borderRadius: 7, backgroundColor: '#FFFFFF' },
  year: {
    position: 'absolute', top: 12, left: 14, color: '#fff',
    fontFamily: serif, fontSize: 40, fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6,
  },
  gb: { fontFamily: serif, fontSize: 76, fontWeight: '800' },
  note: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  cta: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  ctaText: { color: '#000', fontSize: 16, fontWeight: '700' },
});
