import {
  Canvas, ClipOp, FilterMode, MipmapMode, Picture, Skia, createPicture, processTransform3d,
} from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation, useAnimatedReaction, useDerivedValue, useFrameCallback, useSharedValue, withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CARD_SHAPE, useAlbumCards } from '@/components/album/useAlbumCards';
import { mod } from '@/components/album/worklets';
import type { Album } from '@/engine/albums';
import { BUTTON, type Stage } from '@/hooks/useStage';

/**
 * Album cards on a turning cylinder, seen in perspective, after cult-ui's "3D Carousel". The
 * front card is as large as the screen allows and the ring grows with it. Cards at the far
 * side are exchanged as the ring turns, so any number of albums passes by.
 */
const FACES = 10;
const STEP = 360 / FACES;
const GAP = 16;
const CORNER = 24;
/** Seconds a throw carries on before the nearest card comes to the front. */
const THROW = 0.18;
const SETTLE = { stiffness: 120, damping: 20, mass: 1 };
const DEGREES = 180 / Math.PI;

export function AlbumCarousel({ albums, stage, onOpen }: { albums: Album[]; stage: Stage; onOpen: (album: Album) => void }) {
  // The React Compiler moves small functions out of worklets, where they stop working.
  'use no memo';
  const { width, height, box, edge } = stage;
  const count = albums.length;
  // Between the buttons at the top and the layout switch at the bottom.
  const top = edge.top + BUTTON + 16;
  const room = height - top - (edge.bottom + 52 + 16);
  const cw = Math.max(80, Math.min(box.w * 0.8, room / CARD_SHAPE));
  const ch = cw * CARD_SHAPE;
  const [mx, my] = [box.x + box.w / 2, top + room / 2];
  const radius = ((cw + GAP) * FACES) / (2 * Math.PI);
  const perspective = cw * 3.4;
  const { images, show } = useAlbumCards(albums, cw, ch);

  /** Degrees. Turning left brings the next album to the front. */
  const turn = useSharedValue(0);
  const from = useSharedValue(0);
  const ready = useSharedValue<Record<number, number>>({});

  /** The album on a ring place. `slot` counts on without end. */
  const albumAt = (slot: number) => {
    'worklet';
    return mod(slot, Math.max(1, count));
  };

  useAnimatedReaction(
    () => `${Math.round(-turn.get() / STEP)},${count},${cw}`,
    (now, before) => {
      if (now === before || !count) return;
      const front = Math.round(-turn.get() / STEP);
      const near: number[] = [];
      for (let k = 0; k <= 3; k++) near.push(albumAt(front + k), albumAt(front - k));
      scheduleOnRN(show, [...new Set(near)]);
    },
  );

  // New cards fade in over 0.2 s.
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const loaded = images.get();
    const was = ready.get();
    const next: Record<number, number> = {};
    let changed = false;
    for (const key in loaded) {
      const i = Number(key);
      next[i] = Math.min(1, (was[i] ?? 0) + (timeSincePreviousFrame ?? 16.7) / 200);
      if (next[i] !== was[i]) changed = true;
    }
    if (changed) ready.set(next);
  });

  const picture = useDerivedValue(() => {
    const loaded = images.get();
    const seen = ready.get();
    const front = -turn.get() / STEP;
    return createPicture((canvas) => {
      if (!count) return;
      const faces: { slot: number; angle: number; z: number }[] = [];
      for (let slot = Math.ceil(front - FACES / 4); slot <= front + FACES / 4; slot++) {
        const angle = ((slot - front) * STEP) / DEGREES;
        faces.push({ slot, angle, z: Math.cos(angle) });
      }
      faces.sort((a, b) => a.z - b.z);
      const card = Skia.XYWHRect(-cw / 2, -ch / 2, cw, ch);
      const paint = Skia.Paint();
      for (const { slot, angle, z } of faces) {
        const i = albumAt(slot);
        const image = loaded[i];
        if (!image) continue;
        // Cards turn away into nothing instead of showing their backs.
        paint.setAlphaf((seen[i] ?? 0) * Math.min(1, z / 0.6));
        canvas.save();
        canvas.translate(mx, my);
        // The front card lies on the screen itself, so it has exactly its own size.
        canvas.concat(processTransform3d([
          { perspective }, { translate: [0, 0, -radius] }, { rotateY: angle }, { translate: [0, 0, radius] },
        ]));
        canvas.clipRRect(Skia.RRectXY(card, CORNER, CORNER), ClipOp.Intersect, true);
        canvas.drawImageRectOptions(
          image, Skia.XYWHRect(0, 0, image.width(), image.height()), card, FilterMode.Linear, MipmapMode.None, paint,
        );
        canvas.restore();
      }
    }, { width, height });
  });

  const open = (index: number) => { if (albums[index]) onOpen(albums[index]); };
  const settle = (degrees: number, velocity: number) => {
    'worklet';
    turn.set(withSpring(Math.round(degrees / STEP) * STEP, { ...SETTLE, velocity }));
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-3, 3])
    .onStart(() => { cancelAnimation(turn); from.set(turn.get()); })
    // The front card stays under the finger.
    .onUpdate((e) => { turn.set(from.get() + (e.translationX / radius) * DEGREES); })
    .onEnd((e) => {
      const velocity = (e.velocityX / radius) * DEGREES;
      settle(turn.get() + velocity * THROW, velocity);
    });
  const tap = Gesture.Tap()
    .onEnd((e) => {
      if (!count) return;
      const front = -turn.get() / STEP;
      // The card nearest to the front under the finger.
      let best = { slot: 0, z: -2 };
      for (let slot = Math.ceil(front - FACES / 4); slot <= front + FACES / 4; slot++) {
        const a = ((slot - front) * STEP) / DEGREES;
        const edgeAt = (x: number) => {
          const z = Math.cos(a) * radius - Math.sin(a) * x - radius;
          return ((Math.sin(a) * radius + Math.cos(a) * x) * perspective) / (perspective - z);
        };
        const zoom = perspective / (perspective + radius - Math.cos(a) * radius);
        const inX = e.x - mx >= edgeAt(-cw / 2) && e.x - mx <= edgeAt(cw / 2);
        if (inX && Math.abs(e.y - my) <= (ch / 2) * zoom && Math.cos(a) > best.z) best = { slot, z: Math.cos(a) };
      }
      if (best.z > -2) scheduleOnRN(open, albumAt(best.slot));
    });

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <View style={StyleSheet.absoluteFill} accessibilityLabel={`Carousel of ${count} albums. Drag to turn it, tap to open.`}>
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Picture picture={picture} /></Canvas>
      </View>
    </GestureDetector>
  );
}
