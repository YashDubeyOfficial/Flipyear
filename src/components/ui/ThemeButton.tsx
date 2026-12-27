import { GlassButton, Icon } from '@/components/ui/Chrome';
import { useSwitchTheme } from '@/components/ui/ThemeReveal';
import { useSettings } from '@/lib/settings';

/** The sun and moon button. It belongs at the top right, where the circle of the new theme starts. */
export function ThemeButton() {
  const dark = useSettings((s) => s.theme) === 'dark';
  const switchTheme = useSwitchTheme();
  return (
    <GlassButton label={dark ? 'Use the light theme' : 'Use the dark theme'} onPress={() => switchTheme(dark ? 'light' : 'dark')}>
      <Icon name={dark ? 'sun' : 'moon'} size={21} color={dark ? '#FFD84D' : '#F2B01E'} />
    </GlassButton>
  );
}
