import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';

import { OnboardingButton, OnboardingFrame, OnboardingText, OnboardingTitle } from '@/components/onboarding/Frame';
import { YearBooks } from '@/components/onboarding/YearBooks';
import { Icon } from '@/components/ui/Chrome';
import { useRecheckAccess } from '@/hooks/useRecheckAccess';
import { storage, useLibrary } from '@/lib/media';
import { colors } from '@/theme/theme';

const PROMISES = ['Your photos stay on this phone', 'No account needed'];

export default function Permission() {
  const { status, scannedCount, scan } = useLibrary();
  useRecheckAccess();

  useEffect(() => {
    if (status === 'ready') router.replace('/onboarding/result');
  }, [status]);

  const begin = () => {
    // Seen once is enough: from here on the app opens at home, which asks for access itself.
    storage.set('onboarding.done', true);
    scan();
  };

  const denied = status === 'denied';
  const scanning = status === 'scanning';
  return (
    <OnboardingFrame
      step={1}
      art={(space) => <YearBooks {...space} />}
      footer={
        scanning ? (
          <View accessibilityLiveRegion="polite" style={styles.scanning}>
            <ActivityIndicator color={colors.text} />
            <Text style={styles.count}>{scannedCount.toLocaleString()} photos and videos found</Text>
          </View>
        ) : denied ? (
          <>
            <OnboardingButton label="Open Settings" onPress={() => { Linking.openSettings(); }} />
            <OnboardingButton quiet label="Try again" onPress={begin} />
          </>
        ) : (
          <OnboardingButton label={status === 'error' ? 'Try again' : 'Continue'} onPress={begin} />
        )
      }>
      <OnboardingTitle>Your camera roll, as a flipbook</OnboardingTitle>
      {denied ? (
        <OnboardingText>Photo access is off. Turn it on in Settings so Flipbook Cleaner can build your books.</OnboardingText>
      ) : status === 'error' ? (
        <OnboardingText>Your photo library could not be read. Try again in a moment.</OnboardingText>
      ) : (
        <>
          <OnboardingText>
            Every year becomes a book and every month a page. Look back, and drag away the photos you don’t want.
          </OnboardingText>
          <View style={styles.promises}>
            {PROMISES.map((promise) => (
              <View key={promise} style={styles.promise}>
                <Icon name="check" size={17} color={colors.green} />
                <Text style={styles.promiseText}>{promise}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  promises: { gap: 9, marginTop: 2 },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promiseText: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 22 },
  scanning: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  count: { color: colors.text, fontSize: 16, fontVariant: ['tabular-nums'] },
});
