import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { AlbumCover } from '@/components/album/AlbumCover';
import type { Album } from '@/engine/albums';
import { useTheme } from '@/theme/themes';

/** One topic: its name and its albums in a row that scrolls sideways. */
export function AlbumRow({ title, note, albums, side, inset, onOpen }: {
  title: string; note?: string; albums: Album[]; side: number; inset: number; onOpen: (album: Album) => void;
}) {
  const c = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.heading, { color: c.text, paddingHorizontal: inset }]}>{title}</Text>
      {albums.length ? (
        <FlatList
          horizontal
          data={albums}
          keyExtractor={(a) => a.id}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: inset, gap: 14 }}
          initialNumToRender={5}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${item.subtitle}`}
              onPress={() => onOpen(item)}
              style={({ pressed }) => [{ width: side }, pressed && { opacity: 0.7 }]}>
              <AlbumCover album={item} side={side} />
              <Text numberOfLines={1} style={[styles.name, { color: c.text }, item.spot && styles.middle]}>{item.title}</Text>
              <Text numberOfLines={2} style={[styles.count, { color: c.muted }, item.spot && styles.middle]}>{item.subtitle}</Text>
            </Pressable>
          )}
        />
      ) : <Text style={[styles.count, { color: c.muted, paddingHorizontal: inset }]}>{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: { fontSize: 20, fontWeight: '700' },
  name: { fontSize: 17, fontWeight: '700', marginTop: 9 },
  count: { fontSize: 14, lineHeight: 19 },
  middle: { textAlign: 'center' },
});
