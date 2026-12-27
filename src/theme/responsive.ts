import { heightPercentageToDP, widthPercentageToDP } from 'react-native-responsive-screen';

/** Percentage-based dimensions for every screen, capped only where touch targets need stability. */
export const wp = (value: number | string) => widthPercentageToDP(typeof value === 'number' ? `${value}%` : value);
export const hp = (value: number | string) => heightPercentageToDP(typeof value === 'number' ? `${value}%` : value);
