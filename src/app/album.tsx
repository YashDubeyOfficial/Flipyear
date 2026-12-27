import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { OpenPhoto, type Rect } from '@/components/album/OpenPhoto';
import { PhotoGrid } from '@/components/album/PhotoGrid';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { PageLoader } from '@/components/ui/PageLoader';
import { albumById, countLabel, useAlbums } from '@/engine/albums';
import { foundFor, search } from '@/engine/search';
import { useStage } from '@/hooks/useStage';
import { MONTH_NAMES, useLibrary, type PhotoAsset } from '@/lib/media';
import { useTheme } from '@/theme/themes';

const SEARCH = 'search:';
/** A day of the calendar, as in "day:2026-12-22". */
const DAY = 'day:';
const LOADER_AFTER_MS = 180;
const LOADER_MIN_MS = 900;

function contentsOf(id: string) {
  const { assets } = useLibrary.getState();
  if (id === 'all') return { title: 'All photos', photos: assets };
  if (id.startsWith(SEARCH)) {
    const text = id.slice(SEARCH.length);
    return { title: `“${text}”`, photos: foundFor(text) ?? search(text, assets) };
  }
  if (id.startsWith(DAY)) {
    const [year, month, day] = id.slice(DAY.length).split('-').map(Number);
    return { title: `${MONTH_NAMES[month - 1]} ${day}`, photos: assets.filter((a) => a.day === day && a.month === month && a.year === year) };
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

  // The loading screen only comes up when the photos take a moment, and then stays long enough to be seen.
  const [loader, setLoader] = useState<'waiting' | 'shown' | 'over'>('waiting');
  const shownAt = useRef(0);
  const ready = useRef(false);
  useEffect(() => {
    const wait = setTimeout(() => {
      if (ready.current) return;
      shownAt.current = Date.now();
      setLoader('shown');
    }, LOADER_AFTER_MS);
    return () => clearTimeout(wait);
  }, []);
  const onReady = useCallback(() => {
    if (ready.current) return;
    ready.current = true;
    const left = shownAt.current ? LOADER_MIN_MS - (Date.now() - shownAt.current) : 0;
    setTimeout(() => setLoader('over'), Math.max(0, left));
  }, []);

  const empty = !photos.length;
  useEffect(() => { if (!empty) return; if (router.canGoBack()) router.back(); else router.replace('/albums'); }, [empty]);
  if (empty) return <View style={[styles.root, { backgroundColor: c.bg }]} />;

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <PhotoGrid photos={photos} stage={stage} onOpen={open} onReady={onReady} />
      {loader === 'shown' ? (
        <PageLoader photos={photos} title={album.title} note={`Loading ${countLabel(photos.length)}…`} />
      ) : null}
      {/* Keeps the name readable over any photo. */}
      <View pointerEvents="none" style={[styles.shade, { height: stage.edge.top + 84 }]} />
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
  name: { paddingHorizontal: 18, maxWidth: 260 },
  title: { fontSize: 17, fontWeight: '700', flexShrink: 1 },
  shade: { position: 'absolute', left: 0, right: 0, top: 0, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0) 100%)' },
});
