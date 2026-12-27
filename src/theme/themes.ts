import { useSettings, type ThemeMode } from '@/lib/settings';

const dark = {
  mode: 'dark' as ThemeMode,
  bg: '#000000',
  /** Behind the calendar book. */
  desk: '#1C1C21',
  /** Over the month's colour behind the book, so the title and the buttons stay readable. */
  deskShade: 'linear-gradient(180deg, rgba(12,12,16,0.18) 0%, rgba(12,12,16,0.42) 55%, rgba(12,12,16,0.72) 100%)',
  panel: '#1C1C1E',
  /** Pop-up menus. */
  sheet: '#29292C',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.55)',
  /** Tracks and quiet pills. */
  faint: 'rgba(255,255,255,0.14)',
  hairline: 'rgba(255,255,255,0.1)',
  /** Main action button and the text on it. */
  action: '#FFFFFF',
  onAction: '#000000',
  /** Frame of a photo print. */
  print: '#171717',
  /** Round buttons where Liquid Glass is missing. */
  glass: 'rgba(58,58,62,0.78)',
  glassEdge: 'rgba(255,255,255,0.2)',
  bookShadow: 'rgba(0,0,0,0.8)',
  danger: '#FF4B42',
  dangerEdge: 'linear-gradient(270deg, rgba(150,16,12,0.95) 0%, rgba(90,8,6,0.55) 40%, rgba(0,0,0,0) 100%)',
};

export type Theme = typeof dark;

const light: Theme = {
  mode: 'light',
  bg: '#F2F2F7',
  desk: '#E9E9EF',
  deskShade: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.5) 55%, rgba(255,255,255,0.72) 100%)',
  panel: '#FFFFFF',
  sheet: '#FFFFFF',
  text: '#000000',
  muted: 'rgba(0,0,0,0.55)',
  faint: 'rgba(0,0,0,0.09)',
  hairline: 'rgba(0,0,0,0.1)',
  action: '#000000',
  onAction: '#FFFFFF',
  print: '#FFFFFF',
  glass: 'rgba(255,255,255,0.86)',
  glassEdge: 'rgba(0,0,0,0.12)',
  bookShadow: 'rgba(40,40,60,0.38)',
  danger: '#D70015',
  dangerEdge: 'linear-gradient(270deg, rgba(255,59,48,0.9) 0%, rgba(255,59,48,0.4) 40%, rgba(255,59,48,0) 100%)',
};

export const themes = { dark, light };
/** Colours of the chosen theme. The onboarding keeps its own dark `colors`. */
export const useTheme = () => themes[useSettings((s) => s.theme)];
