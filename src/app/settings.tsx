import { router } from 'expo-router';
import {
  Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLibrary } from '@/lib/media';
import { useSettings } from '@/lib/settings';
import { SENTENCE_TEXT, SENTENCE_TITLE, startSentences } from '@/components/album/SentenceCard';
import { cancelSentences, DOWNLOAD_MB, removeSentences, useSentences } from '@/engine/sentences';
import { LAYOUTS } from '@/components/album/LayoutSwitch';
import { ThemeButton } from '@/components/ui/ThemeButton';
import { useSwitchTheme } from '@/components/ui/ThemeReveal';
import { serif } from '@/theme/theme';
import { useTheme } from '@/theme/themes';

export default function Settings() {
  const { assets, scan, limited, chooseMorePhotos } = useLibrary();
  const { theme, tinderDelete, setTinderDelete, albumLayout, setAlbumLayout } = useSettings();
  const c = useTheme();
  const switchTheme = useSwitchTheme();
  const dark = theme === 'dark';
  const { status, progress } = useSentences();
  const loading = status === 'downloading';

  const setSentences = (on: boolean) => {
    if (on) {
      Alert.alert(SENTENCE_TITLE, SENTENCE_TEXT, [
        { text: 'Not now', style: 'cancel' },
        { text: 'Download', onPress: () => { startSentences(); } },
      ]);
    } else if (loading) {
      cancelSentences();
    } else {
      removeSentences();
    }
  };

  const rows: { label: string; action: () => void }[] = [
    {
      label: 'Replay tutorial',
      action: () => router.replace('/onboarding/try'),
    },
    ...(limited
      ? [
          { label: 'Choose more photos', action: () => { chooseMorePhotos(); } },
          { label: 'Give access to all photos', action: () => { Linking.openSettings(); } },
        ]
      : []),
    { label: 'Rescan photo library', action: () => { scan(); router.back(); } },
    { label: 'Privacy policy', action: () => router.push('/privacy') },
  ];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.back()} hitSlop={12}>
        <Text style={[styles.back, { color: c.muted }]}>‹ Back</Text>
      </Pressable>
      <View style={styles.head}>
        <Text style={[styles.title, { color: c.text }]}>Settings</Text>
        <ThemeButton />
      </View>
      <Text style={[styles.muted, { color: c.muted }]}>
        {assets.length} photos and videos indexed · 100% on-device, no uploads.
        {limited ? ' You shared only selected photos, so the rest are not shown.' : ''}
      </Text>

      <View style={[styles.row, { backgroundColor: c.panel }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowText, { color: c.text }]}>Dark theme</Text>
          <Text style={[styles.muted, { color: c.muted }]}>Off = light theme</Text>
        </View>
        <Switch
          value={dark}
          onValueChange={(v) => switchTheme(v ? 'dark' : 'light')}
          trackColor={{ false: c.faint, true: '#1ED760' }}
        />
      </View>

      <View style={[styles.row, { backgroundColor: c.panel }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowText, { color: c.text }]}>Swipe card cleanup</Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            Clean up one big card at a time: left keeps, right deletes. Off = photo wheel.
          </Text>
        </View>
        <Switch
          value={tinderDelete}
          onValueChange={setTinderDelete}
          trackColor={{ false: c.faint, true: '#1ED760' }}
        />
      </View>

      <View style={[styles.row, styles.stacked, { backgroundColor: c.panel }]}>
        <View>
          <Text style={[styles.rowText, { color: c.text }]}>Album layout</Text>
          <Text style={[styles.muted, { color: c.muted }]}>{LAYOUTS.find((l) => l.key === albumLayout)?.about}</Text>
        </View>
        <View accessibilityRole="radiogroup" style={[styles.choices, { backgroundColor: c.faint }]}>
          {LAYOUTS.map((l) => {
            const on = l.key === albumLayout;
            return (
              <Pressable
                key={l.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => setAlbumLayout(l.key)}
                style={[styles.choice, on && { backgroundColor: c.action }]}>
                <Text style={[styles.choiceText, { color: on ? c.onAction : c.text }]}>{l.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.row, { backgroundColor: c.panel }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowText, { color: c.text }]}>Sentence search</Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            {loading ? `Downloading, ${Math.floor(progress * 100)}%`
              : status === 'ready' ? `Find photos with a sentence. Off frees about ${DOWNLOAD_MB} MB.`
              : `Find photos with a sentence. Needs a one-time download of about ${DOWNLOAD_MB} MB.`}
          </Text>
        </View>
        <Switch value={loading || status === 'ready'} onValueChange={setSentences} trackColor={{ false: c.faint, true: '#1ED760' }} />
      </View>

      {rows.map((r) => (
        <Pressable key={r.label} style={[styles.row, { backgroundColor: c.panel }]} onPress={r.action}>
          <Text style={[styles.rowText, { color: c.text }]}>{r.label}</Text>
          <Text style={{ color: c.muted }}>›</Text>
        </Pressable>
      ))}
      <Text style={[styles.muted, { color: c.muted }]}>
        {Platform.OS === 'ios' ? 'Deleted items go to Recently Deleted first, for 30 days.' : 'Deleted items are removed from your phone for good.'}
      </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // Fixed spacing and a readable width, so an open iPhone Duo or a tablet does not inflate the rows.
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 24, gap: 16 },
  back: { fontSize: 16 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: serif, fontSize: 32 },
  muted: { fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: 20, padding: 18, gap: 14,
  },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  choices: { flexDirection: 'row', borderRadius: 14, padding: 3 },
  choice: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 15, fontWeight: '600' },
  rowText: { fontSize: 16, fontWeight: '600' },
});
