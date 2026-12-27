import { create } from 'zustand';
import { storage } from './media';

export type ThemeMode = 'dark' | 'light';
export type AlbumLayout = 'wall' | 'topics' | 'carousel';

type SettingsState = {
  theme: ThemeMode;
  tinderDelete: boolean;
  /** How the Albums screen shows the albums. */
  albumLayout: AlbumLayout;
  setTheme: (t: ThemeMode) => void;
  setTinderDelete: (v: boolean) => void;
  setAlbumLayout: (l: AlbumLayout) => void;
};

/** Phones may still hold the removed 'unfurl' layout, whose place Topics took. */
function keptLayout(): AlbumLayout {
  const kept = storage.getString('settings.albumLayout');
  return kept === 'unfurl' || kept === 'topics' ? 'topics' : kept === 'carousel' ? 'carousel' : 'wall';
}

export const useSettings = create<SettingsState>((set) => ({
  theme: (storage.getString('settings.theme') as ThemeMode) || 'dark',
  tinderDelete: storage.getBoolean('settings.tinderDelete') ?? false,
  albumLayout: keptLayout(),
  setTheme: (theme) => { storage.set('settings.theme', theme); set({ theme }); },
  setTinderDelete: (tinderDelete) => {
    storage.set('settings.tinderDelete', tinderDelete);
    set({ tinderDelete });
  },
  setAlbumLayout: (albumLayout) => { storage.set('settings.albumLayout', albumLayout); set({ albumLayout }); },
}));
