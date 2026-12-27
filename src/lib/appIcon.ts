import { AppState, Platform, type ImageSourcePropType } from 'react-native';

import { duringSystemPrompt, systemPromptOpen } from '@/lib/lock';
import PhotoEngine from '@/modules/photo-engine';

export type AppIcon = 'default' | 'midnight' | 'sunset';

/** The icons to choose from. On Android the default is black already, so Midnight is left out. */
export const APP_ICONS: { key: AppIcon; label: string; picture: ImageSourcePropType }[] = Platform.OS === 'ios'
  ? [
    { key: 'default', label: 'Default', picture: require('../../assets/app-icons/picker/default.png') },
    { key: 'midnight', label: 'Midnight', picture: require('../../assets/app-icons/picker/midnight.png') },
    { key: 'sunset', label: 'Sunset', picture: require('../../assets/app-icons/picker/sunset.png') },
  ]
  : [
    { key: 'default', label: 'Default', picture: require('../../assets/app-icons/picker/android-default.png') },
    { key: 'sunset', label: 'Sunset', picture: require('../../assets/app-icons/picker/android-sunset.png') },
  ];

export const CAN_SWITCH_ICON = !!PhotoEngine?.setAppIcon;

/** Android closes the app when its icon changes, so the change waits there until the owner leaves. */
let next: AppIcon | undefined;
if (Platform.OS === 'android' && CAN_SWITCH_ICON) {
  AppState.addEventListener('change', (now) => {
    if (now !== 'background' || !next || systemPromptOpen()) return;
    const icon = next;
    next = undefined;
    PhotoEngine?.setAppIcon?.(icon).catch((e) => console.warn('The app icon did not change', e));
  });
}

export function currentAppIcon(): AppIcon {
  if (next) return next;
  const name = PhotoEngine?.getAppIcon?.();
  return APP_ICONS.find((i) => i.key === name)?.key ?? 'default';
}

/** iOS confirms the change with its own message. Leaving during that message counts as a failure there. */
export async function setAppIcon(icon: AppIcon) {
  if (Platform.OS === 'android') {
    next = icon;
    return;
  }
  try {
    await duringSystemPrompt(async () => PhotoEngine?.setAppIcon?.(icon));
  } catch (e) {
    if (currentAppIcon() !== icon) throw e;
  }
}
