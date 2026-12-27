import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  PRIVACY_INTRO, PRIVACY_POLICY_URL, PRIVACY_SECTIONS, PRIVACY_UPDATED,
} from '@/lib/privacyPolicy';
import { serif } from '@/theme/theme';
import { useTheme } from '@/theme/themes';

/** The privacy policy, readable offline. */
export default function Privacy() {
  const c = useTheme();
  const text = [styles.text, { color: c.muted }];

  const link = (label: string, url: string) => (
    <Pressable accessibilityRole="link" hitSlop={10} onPress={() => { Linking.openURL(url); }}>
      <Text style={[styles.link, { color: c.text }]}>{label} ›</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
          <Text style={[styles.back, { color: c.muted }]}>‹ Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>Privacy policy</Text>
        <Text style={text}>Last updated: {PRIVACY_UPDATED}</Text>
        <Text style={text}>{PRIVACY_INTRO}</Text>

        {PRIVACY_SECTIONS.map((s) => (
          <View key={s.title} style={[styles.card, { backgroundColor: c.panel }]}>
            <Text accessibilityRole="header" style={[styles.heading, { color: c.text }]}>{s.title}</Text>
            {s.body ? <Text style={text}>{s.body}</Text> : null}
            {s.points?.map((p) => (
              <View key={p} style={styles.point}>
                <Text style={text}>•</Text>
                <Text style={[text, styles.pointText]}>{p}</Text>
              </View>
            ))}
            {s.after ? <Text style={text}>{s.after}</Text> : null}
            {s.link ? link(s.link.label, s.link.url) : null}
          </View>
        ))}
        {link('View this policy online', PRIVACY_POLICY_URL)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 24, gap: 16 },
  back: { fontSize: 16 },
  title: { fontFamily: serif, fontSize: 32 },
  heading: { fontSize: 17, fontWeight: '700' },
  text: { fontSize: 15, lineHeight: 22 },
  link: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  card: { borderRadius: 20, padding: 18, gap: 10 },
  point: { flexDirection: 'row', gap: 10 },
  pointText: { flex: 1 },
});
