import { Canvas, Circle, Group, Path, RoundedRect } from '@shopify/react-native-skia';
import { StyleSheet, Text, View } from 'react-native';

import { display } from '@/theme/palette';
import { posters, type Poster } from '@/theme/posters';

const YEAR = new Date().getFullYear();

/** One closed book in a 100 x 130 box: two sheets, and a cover with a simple landscape. */
function Book({ year, poster, scale }: { year: number; poster: Poster; scale: number }) {
  const sheet = (width: number, inset: number) => ({
    rect: { x: 0, y: inset, width, height: 130 - inset * 2 },
    topLeft: { x: 2, y: 2 }, bottomLeft: { x: 2, y: 2 }, topRight: { x: 16, y: 16 }, bottomRight: { x: 16, y: 16 },
  });
  return (
    <View style={{ width: 100 * scale, height: 130 * scale }}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ scale }]}>
          <RoundedRect rect={sheet(100, 7)} color="#FFFFFF" />
          <RoundedRect rect={sheet(92, 3.5)} color={poster.back} />
          <Group clip="M2 0H68A16 16 0 0 1 84 16V114A16 16 0 0 1 68 130H2A2 2 0 0 1 0 128V2A2 2 0 0 1 2 0Z">
            <RoundedRect x={0} y={0} width={84} height={130} r={0} color={poster.page} />
            <Circle cx={58} cy={66} r={11} color={poster.ink} />
            <Path path="M0 100C14 78 26 74 40 88C52 100 66 98 84 80V130H0Z" color={poster.ink} opacity={0.45} />
            <Path path="M0 116C18 98 34 100 50 110C62 117 74 114 84 106V130H0Z" color={poster.ink} />
            <RoundedRect x={0} y={0} width={5} height={130} r={0} color="rgba(0,0,0,0.16)" />
          </Group>
        </Group>
      </Canvas>
      <Text
        allowFontScaling={false}
        style={[styles.year, { color: poster.ink, width: 84 * scale, fontSize: 30 * scale, lineHeight: 36 * scale, top: 7 * scale }]}>
        {year}
      </Text>
    </View>
  );
}

/** Three years of books, riding the same curve as the year wheel in the app. */
export function YearBooks({ width, height }: { width: number; height: number }) {
  // The group is 288 wide and 182 high in book units.
  const scale = Math.min(width / 288, height / 182);
  const books = [
    { year: YEAR - 2, poster: posters.saffron, x: 16, y: 36, turn: -11 },
    { year: YEAR, poster: posters.green, x: 170, y: 36, turn: 11 },
    { year: YEAR - 1, poster: posters.rose, x: 93, y: 8, turn: 0 },
  ];
  return (
    <View
      accessible accessibilityLabel="Three photo books, one for each year"
      style={{ width: 288 * scale, height: 182 * scale }}>
      {books.map((book) => (
        <View
          key={book.year}
          style={[styles.book, { left: book.x * scale, top: book.y * scale, transform: [{ rotate: `${book.turn}deg` }] }]}>
          <Book year={book.year} poster={book.poster} scale={scale} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  book: { position: 'absolute' },
  year: { position: 'absolute', left: 2, textAlign: 'center', fontFamily: display, includeFontPadding: false },
});
