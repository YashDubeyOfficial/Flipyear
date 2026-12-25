import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, serif } from '@/lib/theme';
import { hp, wp } from '@/lib/responsive';

const PLANS = [
  { id: 'monthly', label: 'Monthly', price: '₹149 / month' },
  { id: 'yearly', label: 'Yearly · 7-day trial', price: '₹599 / year' },
  { id: 'lifetime', label: 'Lifetime', price: '₹799 once' },
];

/** Paywall shell — wire RevenueCat (react-native-purchases) before store submission. */
export default function Paywall() {
  const [plan, setPlan] = useState('yearly');
  return (
    <SafeAreaView style={styles.root}>
      <Pressable onPress={() => router.back()}><Text style={styles.back}>✕</Text></Pressable>
      <Text style={styles.title}>Flipbook Pro</Text>
      <Text style={styles.muted}>
        Unlimited cleanup, all recap templates, cover chooser and widgets.
        Photos never leave your device.
      </Text>
      {PLANS.map((p) => (
        <Pressable
          key={p.id}
          style={[styles.plan, plan === p.id && styles.planOn]}
          onPress={() => setPlan(p.id)}>
          <Text style={styles.planLabel}>{p.label}</Text>
          <Text style={styles.muted}>{p.price}</Text>
        </Pressable>
      ))}
      <Pressable
        style={styles.cta}
        onPress={() => Alert.alert('Not wired yet', 'Connect RevenueCat + store products before release (trd.md).')}>
        <Text style={styles.ctaText}>Continue</Text>
      </Pressable>
      <Text style={styles.muted}>Restore purchases · Terms · Privacy</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: wp(6), gap: hp(2) },
  back: { color: colors.muted, fontSize: 20 },
  title: { color: colors.text, fontFamily: serif, fontSize: 36 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  plan: {
    backgroundColor: colors.panel, borderRadius: wp(5), padding: wp(5), gap: hp(0.5),
    borderWidth: 2, borderColor: 'transparent',
  },
  planOn: { borderColor: colors.green },
  planLabel: { color: colors.text, fontSize: 17, fontWeight: '700' },
  cta: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  ctaText: { color: '#000', fontWeight: '700', fontSize: 16 },
});
