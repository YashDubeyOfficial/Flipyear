import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import { GlassButton, Icon } from '@/components/ui/Chrome';
import { hideFromRecents, systemPromptOpen, unlock } from '@/lib/lock';
import { useTheme } from '@/theme/themes';

const LONG_ABSENCE = 15_000;

/**
 * Shows what is inside only after Face ID, a fingerprint or the phone's passcode. Locks again when
 * the app is left, and stays out of the list of recent apps. A phone without any screen lock opens it.
 */
export function LockGate({ reason, title, note, active = true, keep, ready = true, onCover, children }: {
  /** Shown in the system's question. */
  reason: string;
  title: string; note: string;
  /** Without it the gate stands open. Turning it on locks nothing until the app is left. */
  active?: boolean;
  /** Leaves what is inside running under the lock, so nobody loses their place. */
  keep?: boolean;
  /** Waits with the question until then. */
  ready?: boolean;
  /** Told whenever the inside is hidden or shown again. */
  onCover?: (covered: boolean) => void;
  /** `safe` is false on a phone without any screen lock. */
  children: (safe: boolean) => ReactNode;
}) {
  const c = useTheme();
  const [state, setState] = useState<'locked' | 'open' | 'unprotected'>(active ? 'locked' : 'open');
  const [covered, setCovered] = useState(false);
  const asked = useRef(false);
  const asking = useRef(false);
  const again = useRef(false);
  const pausedAt = useRef(0);

  const ask = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    try {
      const answer = await unlock(reason);
      setState(answer === 'yes' ? 'open' : answer === 'no' ? 'locked' : 'unprotected');
    } catch (e) {
      console.warn('Unlocking failed', e);
      setState('locked');
    } finally {
      asking.current = false;
    }
  }, [reason]);

  useEffect(() => {
    if (!ready || asked.current) return;
    asked.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the answer arrives later, from the system.
    if (active) ask();
  }, [ask, ready, active]);
  useEffect(() => (active ? hideFromRecents() : undefined), [active]);
  const hidden = active && (state === 'locked' || covered);
  useEffect(() => {
    onCover?.(hidden);
    return () => onCover?.(false);
  }, [hidden, onCover]);
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (now) => {
      setCovered(now !== 'active' && !systemPromptOpen());
      const lock = () => { again.current = true; setState('locked'); };
      if (now === 'background') {
        // On iPhone a system question never sends the app to the background, so this is a real departure.
        // On Android it looks the same, and only a long absence gives a departure away.
        if (Platform.OS === 'ios' || !systemPromptOpen()) lock();
        else pausedAt.current = Date.now();
      } else if (now === 'active' && pausedAt.current && Date.now() - pausedAt.current > LONG_ABSENCE) lock();
      if (now === 'active') pausedAt.current = 0;
      if (now === 'active' && again.current) {
        again.current = false;
        ask();
      }
    });
    return () => sub.remove();
  }, [ask, active]);

  const locked = active && state === 'locked';
  return (
    <View style={{ flex: 1 }}>
      {!locked || keep ? (
        <View
          style={{ flex: 1 }}
          accessibilityElementsHidden={hidden}
          importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}>
          {children(state === 'open')}
        </View>
      ) : null}
      {locked ? (
        <View style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: c.bg }]}>
          <View style={[styles.badge, { backgroundColor: c.panel }]}><Icon name="lock" size={34} color={c.text} /></View>
          <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{title}</Text>
          <Text style={[styles.note, { color: c.muted }]}>{note}</Text>
          <GlassButton label="Unlock" onPress={ask} style={styles.button}>
            <Text style={[styles.buttonText, { color: c.text }]}>Unlock</Text>
          </GlassButton>
        </View>
      ) : null}
      {/* iOS takes the picture for the app switcher while the app is only inactive. */}
      {hidden && !locked ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  badge: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 320 },
  button: { marginTop: 26, paddingHorizontal: 28 },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
