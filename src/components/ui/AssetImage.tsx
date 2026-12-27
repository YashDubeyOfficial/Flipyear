import { Image, type ImageProps } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui/Chrome';
import type { PhotoAsset } from '@/lib/media';
import { extensionOf } from '@/lib/similar';

/**
 * Any gallery item: the system decodes photos (HEIC, RAW, GIF, WebP and so on) and
 * supplies the poster frame of videos. A file this phone cannot decode shows its type,
 * so it can still be kept or deleted.
 */
export function AssetImage({ asset, labelSize = 14, ...props }: {
  asset: PhotoAsset; labelSize?: number;
} & Omit<ImageProps, 'source'>) {
  const [failedId, setFailedId] = useState<string>();
  if (failedId === asset.id) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.fallback]}>
        <Icon name={asset.mediaType === 'video' ? 'play' : 'photos'} size={labelSize * 1.8} color="#8E8E93" />
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.type, { fontSize: labelSize }]}>
          {extensionOf(asset)}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: asset.id }}
      recyclingKey={asset.id}
      contentFit="cover"
      style={StyleSheet.absoluteFill}
      onError={() => setFailedId(asset.id)}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  fallback: { backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center', gap: 6 },
  type: { color: '#AEAEB2', fontWeight: '700' },
});
