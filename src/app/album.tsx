import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { OpenPhoto, type Rect } from '@/components/album/OpenPhoto';
import { PhotoGrid } from '@/components/album/PhotoGrid';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { albumById, countLabel, useAlbums } from '@/engine/albums';
import { foundFor, search } from '@/engine/search';
import { useStage } from '@/hooks/useStage';
import { useLibrary, type PhotoAsset } from '@/lib/media';
import { useTheme } from '@/theme/themes';

const SEARCH = 'search:';

function contentsOf(id: string) {
  const { assets } = useLibrary.getState();
  if (id === 'all') return { title: 'All photos', photos: assets };
  if (id.startsWith(SEARCH)) {
    const text = id.slice(SEARCH.length);
    return { title: `“${text}”`, photos: foundFor(text) ?? search(text, assets) };
  }
  const album = albumById(useAlbums.getState().albums, id);
  return { title: album?.title ?? 'Album', photos: album?.photos ?? [] };
}

/** One album: its photos in a plain grid. A tap opens a photo full screen. */
export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const stage = useStage();
  const c = useTheme();
  // Taken once: the grid must not jump while more photos are being sorted.
  const [album] = useState(() => contentsOf(id));
  const assets = useLibrary((s) => s.assets);
  const photos = useMemo(() => {
    const there = new Set(assets.map((a) => a.id));
    return album.photos.every((a) => there.has(a.id)) ? album.photos : album.photos.filter((a) => there.has(a.id));
  }, [album, assets]);

  const openness = useSharedValue(0);
  const [opened, setOpened] = useState<{ asset: PhotoAsset; from: Rect } | null>(null);
  const open = useCallback((asset: PhotoAsset, from: Rect) => setOpened((now) => now ?? { asset, from }), []);

  const empty = !photos.length;
  useEffect(() => { if (empty) router.replace('/albums'); }, [empty]);
  if (empty) return <View style={[styles.root, { backgroundColor: c.bg }]} />;

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <PhotoGrid photos={photos} stage={stage} onOpen={open} />
      <View pointerEvents="box-none" style={[styles.bar, { top: stage.edge.top, left: stage.edge.left, right: stage.edge.right }]}>
        <GlassButton label="Back" onPress={() => router.back()}><Icon name="back" /></GlassButton>
        <GlassButton label={`${album.title}, ${countLabel(photos.length)}`} disabled style={styles.name}>
          <Text numberOfLines={1} style={[styles.title, { color: c.text }]}>{album.title}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{photos.length.toLocaleString()}</Text>
        </GlassButton>
      </View>
      {opened ? (
        <OpenPhoto asset={opened.asset} from={opened.from} stage={stage} openness={openness} onClosed={() => setOpened(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  bar: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { paddingHorizontal: 18, maxWidth: 240 },
  title: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
});
