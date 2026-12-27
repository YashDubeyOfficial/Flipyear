import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActionSheetIOS, Alert, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRecheckAccess } from '@/hooks/useRecheckAccess';
import { useLibrary } from '@/lib/media';
import { APP_ICONS, CAN_SWITCH_ICON, currentAppIcon, setAppIcon, type AppIcon } from '@/lib/appIcon';
import { HAS_BIN } from '@/lib/bin';
import { unlock, type Unlock } from '@/lib/lock';
import { useSettings } from '@/lib/settings';
import { SENTENCE_TEXT, SENTENCE_TITLE, startSentences } from '@/components/album/SentenceCard';
import { cancelSentences, DOWNLOAD_MB, removeSentences, useSentences } from '@/engine/sentences';
import { LAYOUTS } from '@/components/album/LayoutSwitch';
import { ThemeButton } from '@/components/ui/ThemeButton';
import { useSwitchTheme } from '@/components/ui/ThemeReveal';
import { useTheme } from '@/theme/themes';

export default function Settings() {
  const { assets, scan, limited, chooseMorePhotos } = useLibrary();
  const { theme, tinderDelete, setTinderDelete, albumLayout, setAlbumLayout, appLock, setAppLock } = useSettings();
  const c = useTheme();
  const switchTheme = useSwitchTheme();
  const dark = theme === 'dark';
  const themeSwitch = useRef<ComponentRef<typeof View>>(null);
  const setDark = (on: boolean) => {
    themeSwitch.current?.measureInWindow((x, y, w, h) => switchTheme(on ? 'dark' : 'light', { x: x + w / 2, y: y + h / 2 }));
  };
  useRecheckAccess();
  const managePhotos = () => {
    const title = 'You gave access to selected photos only.';
    const [more, all] = ['Select more photos', 'Allow access to all photos'];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title, options: [more, all, 'Cancel'], cancelButtonIndex: 2, userInterfaceStyle: theme },
        (i) => { if (i === 0) chooseMorePhotos(); else if (i === 1) Linking.openSettings(); },
      );
    } else {
      Alert.alert('Photo access', title, [
        { text: 'Cancel', style: 'cancel' },
        { text: all, onPress: () => { Linking.openSettings(); } },
        { text: more, onPress: () => { chooseMorePhotos(); } },
      ], { cancelable: true });
    }
  };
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

  const switchAppLock = async (on: boolean) => {
    // The owner's word is needed both ways.
    const answer = await unlock(on ? 'Lock Flipsy' : 'Remove the lock').catch((): Unlock => 'no');
    if (answer === 'yes' || (answer === 'unprotected' && !on)) setAppLock(on);
    else if (answer === 'unprotected') {
      Alert.alert('Set up a screen lock first', 'Your phone has no passcode, Face ID or fingerprint yet. Add one in its settings, then turn this on.');
    }
  };
  const [icon, setIcon] = useState(currentAppIcon);
  const chooseIcon = (key: AppIcon) => {
    const before = icon;
    if (key === before) return;
    setIcon(key);
    setAppIcon(key).catch(() => {
      setIcon(before);
      Alert.alert('The icon did not change', 'Please try again.');
    });
  };

  const rows: { label: string; action: () => void }[] = [
    {
      label: 'Replay tutorial',
      action: () => router.replace('/onboarding/try'),
    },
    { label: 'Bin', action: () => router.push('/bin') },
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
      </Text>

      {limited ? (
        <Pressable accessibilityRole="button" style={[styles.row, { backgroundColor: c.panel }]} onPress={managePhotos}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowText, { color: c.text }]}>Photo access</Text>
            <Text style={[styles.muted, { color: c.muted }]}>Only the photos you selected are shown.</Text>
          </View>
          <Text style={[styles.rowText, { color: '#1ED760' }]}>Manage</Text>
        </Pressable>
      ) : null}

      <View style={[styles.row, { backgroundColor: c.panel }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowText, { color: c.text }]}>Dark theme</Text>
          <Text style={[styles.muted, { color: c.muted }]}>Off = light theme</Text>
        </View>
        <View ref={themeSwitch} collapsable={false}>
          <Switch value={dark} onValueChange={setDark} trackColor={{ false: c.faint, true: '#1ED760' }} />
        </View>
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

      <View style={[styles.row, { backgroundColor: c.panel }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowText, { color: c.text }]}>Lock Flipsy</Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            {Platform.OS === 'ios'
              ? 'Asks for Face ID, Touch ID or your passcode each time you open the app. The bin is always locked.'
              : 'Asks for your face, fingerprint or screen lock each time you open the app. The bin is always locked.'}
          </Text>
        </View>
        <Switch accessibilityLabel="Lock Flipsy" value={appLock} onValueChange={switchAppLock} trackColor={{ false: c.faint, true: '#1ED760' }} />
      </View>

      {CAN_SWITCH_ICON ? (
        <View style={[styles.row, styles.stacked, { backgroundColor: c.panel }]}>
          <View>
            <Text style={[styles.rowText, { color: c.text }]}>App icon</Text>
            {Platform.OS === 'android' ? <Text style={[styles.muted, { color: c.muted }]}>Changes when you leave Flipsy.</Text> : null}
          </View>
          <View accessibilityRole="radiogroup" style={styles.icons}>
            {APP_ICONS.map(({ key, label, picture }) => (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked: key === icon }}
                onPress={() => chooseIcon(key)}
                style={styles.icon}>
                <View style={[styles.iconFrame, { borderColor: key === icon ? '#1ED760' : 'transparent' }]}>
                  <Image source={picture} style={styles.iconPicture} />
                </View>
                <Text style={[styles.choiceText, { color: key === icon ? c.text : c.muted }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {rows.map((r) => (
        <Pressable key={r.label} style={[styles.row, { backgroundColor: c.panel }]} onPress={r.action}>
          <Text style={[styles.rowText, { color: c.text }]}>{r.label}</Text>
          <Text style={{ color: c.muted }}>›</Text>
        </Pressable>
      ))}
      <Text style={[styles.muted, { color: c.muted }]}>
        {HAS_BIN ? 'Deleted items stay recoverable for 30 days. The bin opens only with your face, fingerprint or passcode.'
          : 'Deleted items are removed from your phone for good.'}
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
  title: { fontWeight: '700', fontSize: 32 },
  muted: { fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: 20, padding: 18, gap: 14,
  },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  choices: { flexDirection: 'row', borderRadius: 14, padding: 3 },
  choice: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 15, fontWeight: '600' },
  icons: { flexDirection: 'row', gap: 22 },
  icon: { alignItems: 'center', gap: 6 },
  iconFrame: { borderWidth: 3, borderRadius: Platform.OS === 'ios' ? 21 : 40, padding: 3 },
  iconPicture: { width: 64, height: 64 },
  rowText: { fontSize: 16, fontWeight: '600' },
});
