import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Chrome';
import { CAROUSEL_ENABLED } from '@/lib/features';
import { useSettings, type AlbumLayout } from '@/lib/settings';
import { useTheme } from '@/theme/themes';

const ALL: { key: AlbumLayout; label: string; about: string }[] = [
  { key: 'wall', label: 'Wall', about: 'An endless wall of albums. Drag any way, tap to open.' },
  { key: 'topics', label: 'Topics', about: 'Trips, people and subjects in rows, with search.' },
  { key: 'carousel', label: 'Carousel', about: 'A turning ring of albums. Drag sideways, tap to open.' },
];
export const LAYOUTS = ALL.filter((l) => l.key !== 'carousel' || CAROUSEL_ENABLED);

/** The album layouts as three icons, to change them while looking at the albums. */
export function LayoutSwitch() {
  const c = useTheme();
  const { albumLayout, setAlbumLayout } = useSettings();
  return (
    <View accessibilityRole="radiogroup" style={[styles.group, { backgroundColor: c.panel }]}>
      {LAYOUTS.map(({ key, label }) => {
        const on = key === albumLayout;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityLabel={`${label} layout`}
            accessibilityState={{ checked: on }}
            onPress={() => setAlbumLayout(key)}
            style={[styles.choice, on && { backgroundColor: c.action }]}>
            <Icon name={key} size={20} color={on ? c.onAction : c.text} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', borderRadius: 26, padding: 4, boxShadow: '0px 4px 18px rgba(0,0,0,0.25)' },
  choice: { width: 52, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
