import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SplashIntro } from '@/components/splash/SplashIntro';
import { ThemeReveal } from '@/components/ui/ThemeReveal';
import { colors } from '@/theme/theme';
import { useTheme } from '@/theme/themes';

// On iOS each screen sets its own status bar, so StatusBar alone has no effect there.
const onIOS = Platform.OS === 'ios';

// SplashIntro hides the native splash once its own first page is drawn.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);
  const theme = useTheme();
  // The onboarding is dark in both themes.
  const own = usePathname().startsWith('/onboarding');
  const bg = own ? colors.bg : theme.bg;
  const bar = own || theme.mode === 'dark' ? 'light' : 'dark';
  // System menus, alerts and the keyboard follow the app's theme.
  useEffect(() => { Appearance.setColorScheme(theme.mode); }, [theme.mode]);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={intro || own || theme.mode === 'dark' ? 'light' : 'dark'} />
      <ThemeReveal>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: bg }, animation: 'fade', ...onIOS && { statusBarStyle: bar } }} />
      </ThemeReveal>
      {intro ? <SplashIntro onDone={endIntro} /> : null}
    </GestureHandlerRootView>
  );
}
