import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { PixelRatio, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AlbumCarousel } from '@/components/album/AlbumCarousel';
import { AlbumRow } from '@/components/album/AlbumRow';
import { AlbumWall } from '@/components/album/AlbumWall';
import { SentenceCard } from '@/components/album/SentenceCard';
import { LayoutSwitch } from '@/components/album/LayoutSwitch';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { PageLoader } from '@/components/ui/PageLoader';
import { buildAlbums, countLabel, useAlbums, type Album, type AlbumKind } from '@/engine/albums';
import { search, searchAlbums, searchWithSentence } from '@/engine/search';
import { letGo, useSentences } from '@/engine/sentences';
import { useStage } from '@/hooks/useStage';
import { useLibrary, type PhotoAsset } from '@/lib/media';
import { useSettings } from '@/lib/settings';
import PhotoEngine from '@/modules/photo-engine';
import { useTheme } from '@/theme/themes';

const TOPICS: { kind: AlbumKind; title: string; none: string }[] = [
  { kind: 'trips', title: 'Trips', none: 'No trips away from home found. Photos without a location are left out.' },
  { kind: 'people', title: 'People', none: 'Nobody shows up in three or more photos.' },
  { kind: 'subjects', title: 'Subjects', none: 'Nothing recognised yet.' },
];

/** With fewer albums the wall would repeat the same card all over. While photos are being sorted, a loading screen stands in. */
const ENOUGH = 4;

/** All albums: as cards on a wall or a carousel, or by topic with word search on top. */
export default function Albums() {
  const { assets, status, scan } = useLibrary();
  const { albums, step, sorted, labelled } = useAlbums();
  const stage = useStage();
  const c = useTheme();
  const layout = useSettings((s) => s.albumLayout);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const sentences = useSentences((s) => s.status);

  // Waits for a short pause in the typing.
  useEffect(() => {
    const wait = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(wait);
  }, [text]);
  // The text model is large, so its memory is freed with this screen.
  useEffect(() => () => { letGo(); }, []);
  useEffect(() => {
    let wanted = true;
    const show = (list: PhotoAsset[]) => { if (wanted) setPhotos(list); };
    if (!query || sentences !== 'ready') show(query ? search(query, assets) : []);
    else {
      searchWithSentence(query, assets).then(show, (e) => {
        console.warn('Sentence search failed', e);
        show(search(query, assets));
      });
    }
    return () => { wanted = false; };
    // Read again as more photos are looked at.
  }, [query, assets, labelled, sentences]);

  useEffect(() => { if (status === 'idle') scan(); }, [status, scan]);
  useEffect(() => { if (status === 'ready' && assets.length) buildAlbums(assets); }, [status, assets]);

  const all = useMemo<Album | null>(() => (assets.length ? {
    id: 'all', kind: 'subjects', title: 'All photos', subtitle: countLabel(assets.length), photos: assets,
  } : null), [assets]);

  // Subjects go by name here: by size they would keep trading places while photos are being sorted.
  const named = useMemo<Album[]>(() => [
    ...(albums.trips ?? []), ...(albums.people ?? []),
    ...[...(albums.subjects ?? [])].sort((a, b) => a.title.localeCompare(b.title)),
    ...(albums.similar ?? []), ...(albums.duplicates ?? []),
  ], [albums]);
  const cards = useMemo(() => (named.length || !all ? named : [all]), [named, all]);
  const reading = status === 'idle' || status === 'scanning';
  const loading = reading || (assets.length > 0 && !sorted && named.length < ENOUGH);

  const library = [all, ...(albums.similar ?? []), ...(albums.duplicates ?? [])].filter((a) => a !== null);

  const found = useMemo<Album[]>(() => {
    if (!query) return [];
    const hits = searchAlbums(query, Object.values(albums).flat());
    return photos.length
      ? [{ id: `search:${query}`, kind: 'subjects', title: `“${query}”`, subtitle: countLabel(photos.length), photos }, ...hits]
      : hits;
  }, [query, photos, albums]);

  const open = (album: Album) => router.push({ pathname: '/album', params: { id: album.id } });
  const side = Math.min(170, Math.max(120, stage.box.w * 0.38));
  const inset = stage.edge.left;

  const switcher = (
    <View pointerEvents="box-none" style={[styles.bar, { bottom: stage.edge.bottom, left: inset, right: stage.edge.right }]}>
      <LayoutSwitch />
    </View>
  );

  if (layout !== 'topics') {
    return (
      <View style={[styles.root, { backgroundColor: c.bg }]}>
        {!PhotoEngine ? (
          <Text style={[styles.missing, { color: c.muted }]}>This view needs the newest version of the app.</Text>
        ) : loading ? (
          <PageLoader
            photos={assets}
            title={reading ? 'Reading your photos' : 'Making your albums'}
            note={reading || !step ? 'This takes a moment.' : `${step.text}. The first time takes a little longer.`}
            progress={!reading && step?.done ? step.done / step.total : undefined}>
            {all ? (
              <GlassButton label="See all photos now" onPress={() => open(all)} style={styles.seeAll}>
                <Text style={[styles.seeAllText, { color: c.text }]}>See all photos now</Text>
              </GlassButton>
            ) : null}
          </PageLoader>
        ) : layout === 'carousel' ? (
          <AlbumCarousel albums={cards} stage={stage} onOpen={open} />
        ) : (
          <AlbumWall albums={cards} stage={stage} density={PixelRatio.get()} onOpen={open} />
        )}
        <View pointerEvents="box-none" style={[styles.bar, { top: stage.edge.top, left: inset, right: stage.edge.right }]}>
          <GlassButton label="Back" onPress={() => router.back()}><Icon name="back" /></GlassButton>
        </View>
        {loading ? null : switcher}
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: stage.edge.top, paddingBottom: stage.edge.bottom + 72, gap: 28 }}>
        <View style={{ paddingLeft: inset, paddingRight: stage.edge.right, gap: 16 }}>
          <View style={styles.head}>
            <GlassButton label="Back" onPress={() => router.back()}><Icon name="back" /></GlassButton>
            <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>Albums</Text>
          </View>
          <View style={[styles.search, { backgroundColor: c.panel }]}>
            <Icon name="search" size={18} color={c.muted} />
            <TextInput
              onChangeText={setText}
              onFocus={() => setSearching(true)}
              placeholder={sentences === 'ready' ? 'Search: dog on a beach at sunset' : 'Search: dog, beach, December 2025'}
              placeholderTextColor={c.muted}
              accessibilityLabel="Search your photos"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
              style={[styles.input, { color: c.text }]}
            />
          </View>
          {searching || text ? <SentenceCard /> : null}
          {step ? (
            <Text style={[styles.note, { color: c.muted }]}>
              {step.text}…{step.done ? ` ${step.done.toLocaleString()} new ${step.done === 1 ? 'photo' : 'photos'} checked` : ''}
            </Text>
          ) : null}
        </View>
        {query ? (
          <AlbumRow
            title="Results" albums={found} side={side} inset={inset} onOpen={open}
            note={step ? 'Nothing yet. Your photos are still being looked at.' : 'Nothing found. Try one word, such as “food”.'}
          />
        ) : (
          <>
            {library.length ? <AlbumRow title="Library" albums={library} side={side} inset={inset} onOpen={open} /> : null}
            {TOPICS.map(({ kind, title, none }) => (
              <AlbumRow
                key={kind} title={title} albums={albums[kind] ?? []} side={kind === 'people' ? side * 0.72 : side} inset={inset}
                onOpen={open} note={step || !albums[kind] ? 'Still looking…' : none}
              />
            ))}
          </>
        )}
      </ScrollView>
      {switcher}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  bar: { position: 'absolute', flexDirection: 'row' },
  missing: { textAlign: 'center', marginTop: 200, paddingHorizontal: 24, fontSize: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontWeight: '700', fontSize: 32 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 14 },
  input: { flex: 1, height: 48, fontSize: 16 },
  note: { fontSize: 14, lineHeight: 20 },
  seeAll: { paddingHorizontal: 22 },
  seeAllText: { fontSize: 16, fontWeight: '600' },
});
