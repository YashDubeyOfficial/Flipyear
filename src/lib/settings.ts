import { create } from 'zustand';
import { storage } from './media';

export type ThemeMode = 'dark' | 'light';

type SettingsState = {
  theme: ThemeMode;
  tinderDelete: boolean;
  setTheme: (t: ThemeMode) => void;
  setTinderDelete: (v: boolean) => void;
};

export const useSettings = create<SettingsState>((set) => ({
  theme: (storage.getString('settings.theme') as ThemeMode) || 'dark',
  tinderDelete: storage.getBoolean('settings.tinderDelete') ?? false,
  setTheme: (theme) => { storage.set('settings.theme', theme); set({ theme }); },
  setTinderDelete: (tinderDelete) => {
    storage.set('settings.tinderDelete', tinderDelete);
    set({ tinderDelete });
  },
}));

export const themeColors = (mode: ThemeMode) =>
  mode === 'dark'
    ? { bg: '#000000', panel: '#1C1C1E', text: '#FFFFFF', muted: 'rgba(255,255,255,0.55)', pill: 'rgba(44,44,46,0.92)' }
    : { bg: '#F2F2F7', panel: '#FFFFFF', text: '#000000', muted: 'rgba(0,0,0,0.55)', pill: 'rgba(255,255,255,0.92)' };
