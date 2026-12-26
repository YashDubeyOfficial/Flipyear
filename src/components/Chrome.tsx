import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import medium from 'expo-symbols/androidWeights/medium';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

const ICONS = {
  back: { ios: 'chevron.left', android: 'chevron_left' },
  book: { ios: 'book', android: 'menu_book' },
  person: { ios: 'person', android: 'person' },
  photos: { ios: 'photo.on.rectangle.angled', android: 'photo_library' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert' },
  close: { ios: 'xmark', android: 'close' },
  star: { ios: 'star.fill', android: 'star' },
  stack: { ios: 'square.on.square', android: 'content_copy' },
  shake: { ios: 'iphone.radiowaves.left.and.right', android: 'vibration' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  trash: { ios: 'trash', android: 'delete' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo' },
  sound: { ios: 'speaker.wave.2.fill', android: 'volume_up' },
  muted: { ios: 'speaker.slash.fill', android: 'volume_off' },
  check: { ios: 'checkmark', android: 'check' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export function Icon({ name, size = 20, color = '#FFFFFF' }: {
  name: keyof typeof ICONS; size?: number; color?: string;
}) {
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => !hasGlass && pressed && { opacity: 0.7 }}>
      {hasGlass ? (
        <GlassView isInteractive colorScheme="dark" style={[styles.button, style]}>{children}</GlassView>
      ) : (
        <View style={[styles.button, styles.fallback, style]}>{children}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 48, height: 48, borderRadius: 24, flexDirection: 'row', gap: 7,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  fallback: {
    backgroundColor: 'rgba(58,58,62,0.78)',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.2)',
  },
});
