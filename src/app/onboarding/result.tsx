import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { YearCard, yearCardSize } from '@/components/book/YearCard';
import { OnboardingButton, OnboardingFrame, OnboardingText, OnboardingTitle, useCompact } from '@/components/onboarding/Frame';
import { YearBooks } from '@/components/onboarding/YearBooks';
import { formatBytes, suggestedCandidates, sumBytes, useLibrary } from '@/lib/media';
import { display } from '@/theme/palette';
import { posters } from '@/theme/posters';

/** What the scan found: the newest book and the space that could be freed. */
export default function Result() {
  const { assets, years } = useLibrary();
  const latest = years[0];
  const extra = suggestedCandidates(assets);
  const count = `${assets.length.toLocaleString()} ${assets.length === 1 ? 'photo or video' : 'photos and videos'}`;

  return (
    <OnboardingFrame
      step={2}
      art={(space) => {
        if (!latest) return <YearBooks {...space} />;
        const card = yearCardSize(1);
        const unit = Math.min((space.width * 0.8) / card.width, (space.height * 0.94) / card.height, 620);
        return <View style={yearCardSize(unit)}><YearCard year={latest.year} photo={latest.cover} unit={unit} /></View>;
      }}
      footer={<OnboardingButton label="Continue" onPress={() => router.replace('/onboarding/try')} />}>
      <OnboardingTitle>{latest ? 'Your books are ready' : 'No photos here yet'}</OnboardingTitle>
      <OnboardingText>
        {latest
          ? `${count} in ${years.length} ${years.length === 1 ? 'book' : 'books'}, one for each year.`
          : 'Take a few photos and your first book appears by itself.'}
      </OnboardingText>
      {extra.length ? (
        <View>
          <Freed bytes={sumBytes(extra)} />
          <OnboardingText>
            could be freed, by our estimate, from screenshots, recordings, bursts and long videos.
          </OnboardingText>
        </View>
      ) : null}
    </OnboardingFrame>
  );
}

function Freed({ bytes }: { bytes: number }) {
  const compact = useCompact();
  return (
    <Text maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1} style={[styles.size, compact && styles.sizeCompact]}>
      {formatBytes(bytes)}
    </Text>
  );
}

const styles = StyleSheet.create({
  size: { color: posters.saffron.page, fontFamily: display, fontSize: 60, lineHeight: 68, letterSpacing: -1, includeFontPadding: false },
  sizeCompact: { fontSize: 46, lineHeight: 54 },
});
