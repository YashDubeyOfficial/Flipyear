import { Pressable, StyleSheet, Text, View } from 'react-native';

import { buildAgain } from '@/engine/albums';
import { cancelSentences, DOWNLOAD_MB, getSentences, notNow, useSentences } from '@/engine/sentences';
import PhotoEngine from '@/modules/photo-engine';
import { useTheme } from '@/theme/themes';

export const SENTENCE_TITLE = 'Search your photos in your own words';
export const SENTENCE_TEXT = `Try “dog on a beach at sunset”. This needs a one-time download of about ${DOWNLOAD_MB} MB. After that, search runs on your phone, and your photos never leave it.`;

/** Downloads the model, then looks at the photos with it. */
export async function startSentences() {
  await getSentences();
  if (useSentences.getState().status === 'ready') buildAgain();
}

/** Asks before anything is downloaded, then shows how far it is. */
export function SentenceCard() {
  const { status, progress } = useSentences();
  const c = useTheme();
  if (!PhotoEngine || status === 'ready' || status === 'asked') return null;
  const loading = status === 'downloading';
  const percent = Math.floor(progress * 100);
  return (
    <View style={[styles.card, { backgroundColor: c.panel }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{loading ? 'Getting sentence search ready' : SENTENCE_TITLE}</Text>
      <Text style={[styles.text, { color: c.muted }]}>
        {loading ? `${percent}% of about ${DOWNLOAD_MB} MB. You can keep using the app.`
          : status === 'failed' ? 'The download stopped. Check your connection and try again. It goes on where it stopped.' : SENTENCE_TEXT}
      </Text>
      {loading ? (
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }} style={[styles.track, { backgroundColor: c.faint }]}>
          <View style={[styles.bar, { width: `${percent}%` }]} />
        </View>
      ) : null}
      <View style={styles.buttons}>
        {loading ? null : (
          <Pressable accessibilityRole="button" onPress={startSentences} style={[styles.button, { backgroundColor: c.action }]}>
            <Text style={[styles.label, { color: c.onAction }]}>{status === 'failed' ? 'Try again' : 'Download'}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={loading ? cancelSentences : notNow} style={[styles.button, { backgroundColor: c.faint }]}>
          <Text style={[styles.label, { color: c.text }]}>{loading ? 'Cancel' : 'Not now'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 18, gap: 10 },
  title: { fontSize: 17, fontWeight: '700' },
  text: { fontSize: 14, lineHeight: 20 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#1ED760' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 4 },
  button: { minHeight: 44, borderRadius: 22, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '600' },
});
