import { router } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { storage, useLibrary } from '@/lib/media';
import { hp, wp } from '@/lib/responsive';
import { themeColors, useSettings } from '@/lib/settings';
import { serif } from '@/lib/theme';

export default function Settings() {
  const { assets, scan } = useLibrary();
  const { theme, setTheme, tinderDelete, setTinderDelete } = useSettings();
  const c = themeColors(theme);

  const rows: { label: string; action: () => void }[] = [
    {
      label: 'Replay tutorial',
      action: () => { storage.set('onboarding.done', false); router.replace('/onboarding/try'); },
    },
    { label: 'Rescan photo library', action: () => { scan(); router.back(); } },
    { label: 'Go Pro', action: () => router.push('/paywall') },
  ];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <Pressable onPress={() => router.back()}>
        <Text style={[styles.back, { color: c.muted }]}>‹ Back</Text>
      </Pressable>
      <Text style={[styles.title, { color: c.text }]}>Settings</Text>
      <Text style={[styles.muted, { color: c.muted }]}>
        {assets.length} photos and videos indexed · 100% on-device, no uploads.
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
          <Text style={[styles.rowText, { color: c.text }]}>Tinder-style delete</Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            Swipe left to keep, right to delete. Off = drag right only.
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
        Deleted items go to Recently Deleted first (30 days on iOS).
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: wp(6), gap: hp(2) },
  back: { fontSize: 16 },
  title: { fontFamily: serif, fontSize: 32 },
  muted: { fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: wp(5), padding: wp(4.5), gap: wp(3.5),
  },
  rowText: { fontSize: 16, fontWeight: '600' },
});
