import { memo, useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Rect } from '@/components/album/OpenPhoto';
import { captionOf, titleOf } from '@/components/album/caption';
import { AssetImage } from '@/components/ui/AssetImage';
import { BUTTON, type Stage } from '@/hooks/useStage';
import type { PhotoAsset } from '@/lib/media';
import { durationLabel } from '@/lib/similar';

const GAP = 2;
/** Width a photo should have at least; there are never fewer than three in a row. */
const TILE = 120;
/** Longest the loading screen covers the photos. */
const PATIENCE_MS = 5000;

type Open = (asset: PhotoAsset, from: Rect) => void;

const Tile = memo(function Tile({ asset, side, stage, onOpen, onLoaded }: {
  asset: PhotoAsset; side: number; stage: Stage; onOpen: Open; onLoaded: () => void;
}) {
  const place = useRef<ComponentRef<typeof Pressable>>(null);
  const press = () => {
    place.current?.measureInWindow((x, y, w, h) => {
      onOpen(asset, { x: x + w / 2 - stage.width / 2, y: y + h / 2 - stage.height / 2, w, h });
    });
  };
  return (
    <Pressable
      ref={place}
      accessibilityRole="imagebutton"
      accessibilityLabel={`${titleOf(asset)}, ${captionOf(asset)}`}
      onPress={press}
      style={({ pressed }) => [styles.tile, { width: side, height: side }, pressed && { opacity: 0.7 }]}>
      <AssetImage asset={asset} onLoadEnd={onLoaded} />
      {asset.mediaType === 'video' ? <Text style={styles.time}>{durationLabel(asset.durationSec)}</Text> : null}
    </Pressable>
  );
});

/** An album's photos in plain rows, scrolling under the floating buttons. */
export function PhotoGrid({ photos, stage, onOpen, onReady }: {
  photos: PhotoAsset[]; stage: Stage; onOpen: Open;
  /** Called once the first screenful is there, or cannot be shown. */
  onReady: () => void;
}) {
  const { box, edge } = stage;
  const columns = Math.max(3, Math.floor((box.w + GAP) / (TILE + GAP)));
  const side = (box.w - GAP * (columns - 1)) / columns;
  const top = edge.top + BUTTON + 14;
  const row = side + GAP;
  const first = Math.min(photos.length, columns * Math.max(1, Math.floor((stage.height - top) / row)));
  const loaded = useRef(0);
  const onLoaded = useCallback(() => {
    loaded.current += 1;
    if (loaded.current >= first) onReady();
  }, [first, onReady]);
  // A photo that comes from iCloud must not hold up the others for long.
  useEffect(() => {
    const late = setTimeout(onReady, PATIENCE_MS);
    return () => clearTimeout(late);
  }, [onReady]);
  const renderItem = useCallback(
    ({ item }: { item: PhotoAsset }) => <Tile asset={item} side={side} stage={stage} onOpen={onOpen} onLoaded={onLoaded} />,
    [side, stage, onOpen, onLoaded],
  );
  return (
    <View style={{ flex: 1, paddingLeft: box.x }}>
      <FlatList
        // A foldable opening changes the row length, which a list cannot do while it lives.
        key={columns}
        data={photos}
        numColumns={columns}
        keyExtractor={(a) => a.id}
        renderItem={renderItem}
        getItemLayout={(_, i) => ({ length: row, offset: top + row * i, index: i })}
        columnWrapperStyle={{ gap: GAP, marginBottom: GAP }}
        contentContainerStyle={{ width: box.w, paddingTop: top, paddingBottom: edge.bottom }}
        contentInsetAdjustmentBehavior="never"
        initialNumToRender={Math.ceil(stage.height / row) + 1}
        windowSize={7}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden', backgroundColor: 'rgba(128,128,128,0.2)' },
  time: {
    position: 'absolute', right: 6, bottom: 4, color: '#FFFFFF', fontSize: 12, fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4,
  },
});
