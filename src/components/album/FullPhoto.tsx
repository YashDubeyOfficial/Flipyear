import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { AssetImage } from '@/components/ui/AssetImage';
import type { PhotoAsset } from '@/lib/media';

function Video({ asset }: { asset: PhotoAsset }) {
  const player = useVideoPlayer(null, (p) => { p.loop = true; });
  useEffect(() => {
    let live = true;
    // Gallery videos must load asynchronously: iOS resolves ph:// addresses first.
    player.replaceAsync({ uri: asset.id }).then(() => { if (live) player.play(); }, () => {});
    return () => { live = false; };
  }, [asset.id, player]);
  return <VideoView player={player} nativeControls={false} contentFit="cover" surfaceType="textureView" pointerEvents="none" style={StyleSheet.absoluteFill} />;
}

/** The opened photo, or the video playing once it has `settled` in place. */
export function FullPhoto({ asset, settled, onLoad }: { asset: PhotoAsset; settled: boolean; onLoad?: () => void }) {
  return (
    <>
      <AssetImage asset={asset} labelSize={22} onLoad={onLoad} />
      {settled && asset.mediaType === 'video' ? <Video asset={asset} /> : null}
    </>
  );
}
