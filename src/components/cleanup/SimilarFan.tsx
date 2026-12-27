import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withDelay, withSpring, type SharedValue,
} from 'react-native-reanimated';

import { PhotoTile, tileSize } from '@/components/cleanup/PhotoTile';
import { SwipeCard } from '@/components/cleanup/SwipeCard';
import type { PhotoAsset } from '@/lib/media';
import type { Stage } from '@/hooks/useStage';

const MOVE = { damping: 19, stiffness: 170, mass: 0.9 };
export const FAN_CLOSE_MS = 360;

type Spot = { x: number; y: number; rotate: number; scale: number };

/** Two staggered columns that bow around the wheel's centre line. */
function scatter(count: number): Spot[] {
  const leftCount = Math.ceil(count / 2);
  const rightCount = count - leftCount;
  const shrink = Math.min(1, 3 / leftCount);
  return Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    const row = Math.floor(i / 2);
    const y = left
      ? (row - (leftCount - 1) / 2) * 0.36 * shrink
      : (row - (rightCount - 1) / 2) * 0.42 * shrink + (count === 2 ? 0.05 : 0);
    return {
      // Starts to the right of the date.
      x: left ? 0.575 - Math.abs(y) * 0.06 : 0.85,
      y,
      rotate: y * 15,
      scale: 0.62 * shrink,
    };
  });
}

function FanCard({
  asset, spot, order, home, stage, closing, starred, pull, onStar, onDelete,
}: {
  asset: PhotoAsset; spot: Spot; order: number; home: Spot; stage: Stage; closing: boolean;
  starred: boolean; pull: SharedValue<number>;
  onStar: () => void; onDelete: () => void;
}) {
  const { unit: u, originX, centerY } = stage;
  const size = tileSize(asset, u);
  const x = useSharedValue(home.x);
  const y = useSharedValue(home.y);
  const rotate = useSharedValue(home.rotate);
  const scale = useSharedValue(home.scale);
  const to = closing ? home : spot;

  useEffect(() => {
    const go = (v: number) => withDelay(closing ? 0 : order * 28, withSpring(v, MOVE));
    x.set(go(to.x));
    y.set(go(to.y));
    rotate.set(go(to.rotate));
    scale.set(go(to.scale));
  }, [closing, order, rotate, scale, to.rotate, to.scale, to.x, to.y, x, y]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: originX + x.get() * u - size.width / 2 },
      { translateY: centerY + y.get() * u - size.height / 2 },
      { rotateZ: `${rotate.get()}deg` },
      { scale: scale.get() },
    ],
  }));
  return (
    <Animated.View style={[styles.card, size, { zIndex: starred ? 20 : 10 - order }, style]}>
      <SwipeCard
        enabled={!closing}
        unit={u}
        exitDistance={stage.width * 1.5}
        radius={u * 0.035}
        pull={pull}
        resetKey={asset.id}
        onDelete={onDelete}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={starred ? 'Photo to keep' : 'Mark as the photo to keep'}
          onPress={onStar}>
          <PhotoTile asset={asset} unit={u} starred={starred} />
        </Pressable>
      </SwipeCard>
    </Animated.View>
  );
}

/** Opened stack of similar shots: tap to star the keeper, drag right to delete. */
export function SimilarFan({
  assets, bestId, stage, cardX, closing, pull, onStar, onDelete,
}: {
  assets: PhotoAsset[]; bestId: string; stage: Stage; cardX: number; closing: boolean;
  pull: SharedValue<number>;
  onStar: (id: string) => void; onDelete: (id: string) => void;
}) {
  const spots = scatter(assets.length);
  let spare = 0;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {assets.map((a, i) => {
        const starred = a.id === bestId;
        // Matches the closed stack: keeper square on, spares tilted behind it.
        const tilt = starred ? 0 : spare++ % 2 ? -4 : 4;
        return (
          <FanCard
            key={a.id}
            asset={a}
            spot={spots[i]}
            order={i}
            home={{ x: cardX + tilt * 0.003, y: 0, rotate: tilt, scale: 1 }}
            stage={stage}
            closing={closing}
            starred={starred}
            pull={pull}
            onStar={() => onStar(a.id)}
            onDelete={() => onDelete(a.id)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ card: { position: 'absolute', left: 0, top: 0 } });
