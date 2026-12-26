import { router } from 'expo-router';
import {
  Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PRIVACY_POLICY_URL } from '@/lib/links';
import { storage, useLibrary } from '@/lib/media';
import { themeColors, useSettings } from '@/lib/settings';
import { serif } from '@/lib/theme';

export default function Settings() {
  const { assets, scan, limited, chooseMorePhotos } = useLibrary();
  const { theme, setTheme, tinderDelete, setTinderDelete } = useSettings();
  const c = themeColors(theme);

  const rows: { label: string; action: () => void }[] = [
    {
      label: 'Replay tutorial',
      action: () => { storage.set('onboarding.done', false); router.replace('/onboarding/try'); },
    },
    ...(limited
      ? [
          { label: 'Choose more photos', action: () => { chooseMorePhotos(); } },
          { label: 'Give access to all photos', action: () => { Linking.openSettings(); } },
        ]
      : []),
    { label: 'Rescan photo library', action: () => { scan(); router.back(); } },
    { label: 'Go Pro', action: () => router.push('/paywall') },
    { label: 'Privacy policy', action: () => { Linking.openURL(PRIVACY_POLICY_URL); } },
  ];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.back()} hitSlop={12}>
        <Text style={[styles.back, { color: c.muted }]}>‹ Back</Text>
      </Pressable>
      <Text style={[styles.title, { color: c.text }]}>Settings</Text>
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
          value={theme === 'dark'}
          onValueChange={(v) => setTheme(v ? 'dark' : 'light')}
          trackColor={{ true: '#1ED760' }}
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
          trackColor={{ true: '#1ED760' }}
        />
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
  title: { fontFamily: serif, fontSize: 32 },
  muted: { fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: 20, padding: 18, gap: 14,
  },
  rowText: { fontSize: 16, fontWeight: '600' },
});
