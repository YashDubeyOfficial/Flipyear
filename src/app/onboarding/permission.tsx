import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLibrary } from '@/lib/media';
import { useRecheckAccess } from '@/lib/useRecheckAccess';
import { colors, serif } from '@/lib/theme';
import { hp, wp } from '@/lib/responsive';

export default function Permission() {
  const { status, scannedCount, scan } = useLibrary();
  useRecheckAccess();

  useEffect(() => {
    if (status === 'ready') router.replace('/onboarding/result');
  }, [status]);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.center}>
        <Text style={styles.title}>Your camera roll,{'\n'}as a flipbook.</Text>
        <Text style={styles.sub}>
          Every year becomes a book, every month a page. Clean up by dragging
          photos right — while you look back at them.
        </Text>
        <Text style={styles.privacy}>✓ 100% on-device{'\n'}✓ No uploads, no account</Text>
        {status === 'scanning' ? (
          <>
            <ActivityIndicator color={colors.green} size="large" />
            <Text style={styles.sub}>Scanning… {scannedCount} photos and videos</Text>
          </>
        ) : status === 'denied' ? (
          <>
            <Text style={styles.sub}>Photo access is off. Flipbook Cleaner needs it to build your year books.</Text>
            <Pressable style={styles.cta} onPress={() => Linking.openSettings()}>
              <Text style={styles.ctaText}>Open Settings</Text>
            </Pressable>
            <Pressable onPress={scan}><Text style={styles.link}>Try again</Text></Pressable>
          </>
        ) : (
          <Pressable style={styles.cta} onPress={scan}>
            <Text style={styles.ctaText}>Continue</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', padding: wp(7), gap: hp(2.7) },
  title: { color: colors.text, fontFamily: serif, fontSize: 40, lineHeight: 46 },
  sub: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  privacy: { color: colors.green, fontSize: 15, lineHeight: 24, fontWeight: '600' },
  cta: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  ctaText: { color: '#000', fontSize: 16, fontWeight: '700' },
  link: { color: colors.muted, textAlign: 'center' },
});
