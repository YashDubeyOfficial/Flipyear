/** Display serif, embedded by the expo-font plugin (same name on iOS and Android). */
export const display = 'SourceSerif4-Black';

const YEAR = ['#AF52DE', '#0A84FF', '#FF9500', '#30B8C8', '#FFCC00', '#FF4336', '#34C759'];
export const yearColor = (year: number) => YEAR[((year - 2020) % YEAR.length + YEAR.length) % YEAR.length];

const MONTH = [
  '#B9555A', '#C79A3B', '#3F8F74', '#C8687C', '#5A8FBD', '#3C9A7C',
  '#8D6AAB', '#DB7A49', '#4F8FA8', '#C9636A', '#9484B6', '#3B8C96',
];
export const monthColor = (month: number) => MONTH[month - 1];
