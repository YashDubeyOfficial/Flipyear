import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import medium from 'expo-symbols/androidWeights/medium';
import { createContext, useContext, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/themes';

const ICONS = {
  back: { ios: 'chevron.left', android: 'chevron_left' },
  wall: { ios: 'square.grid.3x3.fill', android: 'grid_on' },
  topics: { ios: 'rectangle.grid.1x2.fill', android: 'view_agenda' },
  carousel: { ios: 'rectangle.portrait.on.rectangle.portrait.angled.fill', android: 'view_carousel' },
  search: { ios: 'magnifyingglass', android: 'search' },
  book: { ios: 'book', android: 'menu_book' },
  moon: { ios: 'moon.fill', android: 'dark_mode' },
  sun: { ios: 'sun.max.fill', android: 'light_mode' },
  person: { ios: 'person', android: 'person' },
  photos: { ios: 'photo.on.rectangle.angled', android: 'photo_library' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  rotate: { ios: 'rotate.right', android: 'screen_rotation' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert' },
  close: { ios: 'xmark', android: 'close' },
  star: { ios: 'star.fill', android: 'star' },
  stack: { ios: 'square.on.square', android: 'content_copy' },
  shake: { ios: 'iphone.radiowaves.left.and.right', android: 'vibration' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  lock: { ios: 'lock.fill', android: 'lock' },
  trash: { ios: 'trash', android: 'delete' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo' },
  sound: { ios: 'speaker.wave.2.fill', android: 'volume_up' },
  muted: { ios: 'speaker.slash.fill', android: 'volume_off' },
  check: { ios: 'checkmark', android: 'check' },
} as const satisfies Record<string, SymbolViewProps['name']>;

/** Icon colour inside a button. Elsewhere icons lie on photos and stay white. */
const Tint = createContext('#FFFFFF');

export function Icon({ name, size = 20, color: own }: {
  name: keyof typeof ICONS; size?: number; color?: string;
}) {
  const tint = useContext(Tint);
  const color = own ?? tint;
  // Material's play symbol is an outline; the wheel needs a solid pointer.
  if (name === 'play' && Platform.OS === 'android') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            width: 0, height: 0, borderTopWidth: size * 0.4, borderBottomWidth: size * 0.4, borderLeftWidth: size * 0.7,
            borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: color,
          }}
        />
      </View>
    );
  }
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      weight={{ ios: 'semibold', android: medium }}
      style={{ width: size, height: size }}
    />
  );
}

const hasGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** Liquid Glass on iOS 26+, a translucent capsule everywhere else. */
export function GlassButton({ children, onPress, label, style, disabled }: {
  children: ReactNode; onPress?: () => void; label: string;
  style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const c = useTheme();
  return (
    <Tint.Provider value={c.text}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => !hasGlass && pressed && { opacity: 0.7 }}>
      {hasGlass ? (
        <GlassView isInteractive colorScheme={c.mode} style={[styles.button, style]}>{children}</GlassView>
      ) : (
        <View style={[styles.button, styles.fallback, { backgroundColor: c.glass, borderColor: c.glassEdge }, style]}>{children}</View>
      )}
    </Pressable>
    </Tint.Provider>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 48, height: 48, borderRadius: 24, flexDirection: 'row', gap: 7,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  fallback: { borderWidth: StyleSheet.hairlineWidth },
});
