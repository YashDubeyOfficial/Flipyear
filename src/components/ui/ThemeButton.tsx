import { useRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import { GlassButton, Icon } from '@/components/ui/Chrome';
import { useSwitchTheme } from '@/components/ui/ThemeReveal';
import { useSettings } from '@/lib/settings';

/** The sun and moon button. The new theme bursts out of it. */
export function ThemeButton() {
  const place = useRef<ComponentRef<typeof View>>(null);
  const dark = useSettings((s) => s.theme) === 'dark';
  const switchTheme = useSwitchTheme();
  const press = () => {
    place.current?.measureInWindow((x, y, w, h) => switchTheme(dark ? 'light' : 'dark', { x: x + w / 2, y: y + h / 2 }));
  };
  return (
    <View ref={place} collapsable={false}>
      <GlassButton label={dark ? 'Use the light theme' : 'Use the dark theme'} onPress={press}>
        <Icon name={dark ? 'sun' : 'moon'} size={21} color={dark ? '#FFD84D' : '#F2B01E'} />
      </GlassButton>
    </View>
  );
}
