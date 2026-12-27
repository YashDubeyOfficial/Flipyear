import {
  Canvas, FilterMode, MipmapMode, Picture, Skia, TileMode, createPicture,
} from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CARD_SHAPE, useAlbumCards } from '@/components/album/useAlbumCards';
import { clock, mod } from '@/components/album/worklets';
import type { Album } from '@/engine/albums';
import type { Stage } from '@/hooks/useStage';

/**
 * An endless wall of album cards to drag or throw in any direction. It leans away at the
 * edges while it moves, and a tap opens the album. A port of 21st.dev's "Infinite Gallery"
 * by reacthive with smaller tiles; the numbers of the movement are the original's.
 */
/** Largest card width. On phones a card takes about half the screen. */
const TILE = 240;
const SHARE = 0.53;
const GAP = 8;
const RADIUS = 14;
const BEND = 0.6;
const FRICTION = 4.2;
const TOP_SPEED = 2600;
/** Tiles kept ready beyond the screen edge. */
const MARGIN = 1;

/** Draws one tile: finds the wall point under each pixel, then samples the photo there. */
const TILE_SHADER = Skia.RuntimeEffect.Make(`
uniform shader image;
uniform float2 view;
uniform float2 center;
uniform float2 tile;
uniform float2 pixels;
uniform float2 split;
uniform float scale;
uniform float bend;
uniform float radius;
uniform float density;
uniform float alpha;

half4 main(float2 xy) {
  float2 n = (xy - view * 0.5) / (view * 0.5);
  float2 m = n;
  for (int i = 0; i < 6; i++) { m = n / (1.0 + bend * dot(m, m) * 0.5); }
  float2 local = m * view * 0.5 / scale - center;
  float2 uv = local / tile + 0.5;
  half r = image.eval((uv + split) * pixels).r;
  half g = image.eval(uv * pixels).g;
  half b = image.eval((uv - split) * pixels).b;
  float2 q = abs(local) - (tile * 0.5 - radius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  half a = half(clamp(0.5 - d * density, 0.0, 1.0) * alpha);
  return half4(r, g, b, 1.0) * a;
}`)!;

export function AlbumWall({ albums, stage, density, onOpen }: {
  albums: Album[]; stage: Stage; density: number; onOpen: (album: Album) => void;
}) {
  // The React Compiler moves small functions out of worklets, where they stop working.
  'use no memo';
  const { width, height } = stage;
  const tw = Math.min(TILE, Math.round(width * SHARE));
  const th = tw * CARD_SHAPE;
  const px = tw + GAP;
  const py = th + GAP;
  const count = albums.length;
  // The original moves on by half its tiles each row. With many albums the golden section keeps
  // the same one from coming back within a few rows.
  const rowStep = count > 12 ? Math.round(count * 0.382) : count === 2 ? 1 : Math.floor(count / 2) + 1;
  const { images, show } = useAlbumCards(albums, tw, th);

  const wall = useSharedValue({
    x: 0, y: 0, vx: 0, vy: 0, speed: 0, dirX: 0, dirY: 0, scale: 1, lastX: 0, lastY: 0,
    held: false, movedAt: 0, moved: 0,
    /** How far each card has faded in, 0..1. */
    ready: {} as Record<number, number>,
  });

  // Worklets shared by drawing and touch.
  const layerAt = (c: number, r: number) => {
    'worklet';
    return mod(c + r * rowStep, Math.max(1, count));
  };
  const cellCenter = (c: number, r: number) => {
    'worklet';
    return { x: c * px, y: r * py + (mod(c, 2) === 1 ? py / 2 : 0) };
  };
  const bendAt = (speed: number) => {
    'worklet';
    return BEND * 0.45 * Math.min(1, speed / TOP_SPEED);
  };

  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(0.05, (timeSincePreviousFrame ?? 16.7) / 1000);
    if (dt <= 0) return;
    const w = wall.get();
    let awake = w.held || w.vx !== 0 || w.vy !== 0 || w.speed > 1;
    const next = { ...w };
    if (!w.held) {
      next.x -= w.vx * dt;
      next.y -= w.vy * dt;
      const slow = Math.exp(-dt * FRICTION);
      next.vx *= slow;
      next.vy *= slow;
      if (Math.hypot(next.vx, next.vy) < 4) { next.vx = 0; next.vy = 0; }
    }
    const pace = Math.hypot(next.x - w.lastX, next.y - w.lastY) / dt;
    if (pace > 1) {
      next.dirX = (w.lastX - next.x) / (pace * dt);
      next.dirY = (w.lastY - next.y) / (pace * dt);
    }
    next.lastX = next.x;
    next.lastY = next.y;
    next.speed += (pace - w.speed) * (1 - Math.exp(-dt * 8));
    const scale = 1 - 0.08 * BEND * Math.min(1, next.speed / TOP_SPEED);
    next.scale += (scale - w.scale) * (1 - Math.exp(-dt * 6));
    if (Math.abs(scale - next.scale) > 0.0005) awake = true;

    const loaded = images.get();
    const ready: Record<number, number> = {};
    for (const key in loaded) {
      const i = Number(key);
      const was = w.ready[i] ?? 0;
      ready[i] = Math.min(1, was + dt / 0.5);
      if (was < 1) awake = true;
    }
    next.ready = ready;
    if (!awake) return;
    wall.set(next);
  });

  // Tells the loader which albums are near, nearest first, each time a new row or column shows.
  useAnimatedReaction(
    () => {
      const { x, y } = wall.get();
      return `${Math.round(x / px)},${Math.round(y / py)},${width},${height},${count}`;
    },
    (now, before) => {
      if (now === before || !count) return;
      const { x, y } = wall.get();
      const cols = Math.ceil(width / 2 / px) + MARGIN;
      const rows = Math.ceil(height / 2 / py) + MARGIN;
      const cells: { i: number; d: number }[] = [];
      for (let c = Math.round(x / px) - cols; c <= Math.round(x / px) + cols; c++) {
        for (let r = Math.round(y / py) - rows; r <= Math.round(y / py) + rows; r++) {
          const p = cellCenter(c, r);
          cells.push({ i: layerAt(c, r), d: Math.hypot(p.x - x, p.y - y) });
        }
      }
      cells.sort((a, b) => a.d - b.d);
      scheduleOnRN(show, [...new Set(cells.map((cell) => cell.i))]);
    },
  );

  const picture = useDerivedValue(() => {
    const w = wall.get();
    const loaded = images.get();
    const scale = w.scale;
    const bend = bendAt(w.speed);
    const shift = Math.min(1, w.speed / 3000) * BEND * 0.006;
    const [hw, hh] = [width / 2, height / 2];
    return createPicture((canvas) => {
      if (!count) return;
      const paint = Skia.Paint();
      const [cw, ch] = [hw / w.scale, hh / w.scale];
      for (let c = Math.floor((w.x - cw) / px) - 1; c <= Math.ceil((w.x + cw) / px) + 1; c++) {
        for (let r = Math.floor((w.y - ch) / py) - 2; r <= Math.ceil((w.y + ch) / py) + 1; r++) {
          const p = cellCenter(c, r);
          const i = layerAt(c, r);
          const image = loaded[i];
          const alpha = w.ready[i] ?? 0;
          if (!image || alpha <= 0) continue;
          // Bounds of the leaning tile on screen.
          const cx = p.x - w.x;
          const cy = p.y - w.y;
          let [l, t, rr, b] = [1e9, 1e9, -1e9, -1e9];
          for (let k = 0; k < 9; k++) {
            const nx = ((cx + ((k % 3) - 1) * tw * 0.5) * scale) / hw;
            const ny = ((cy + (Math.floor(k / 3) - 1) * th * 0.5) * scale) / hh;
            const f = 1 + bend * (nx * nx + ny * ny) * 0.5;
            l = Math.min(l, nx * f * hw + hw);
            rr = Math.max(rr, nx * f * hw + hw);
            t = Math.min(t, ny * f * hh + hh);
            b = Math.max(b, ny * f * hh + hh);
          }
          if (rr < 0 || b < 0 || l > width || t > height) continue;
          const photo = image.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None);
          paint.setShader(TILE_SHADER.makeShaderWithChildren(
            [
              width, height, cx, cy, tw, th, image.width(), image.height(), w.dirX * shift, w.dirY * shift,
              scale, bend, RADIUS, density, alpha,
            ],
            [photo],
          ));
          canvas.drawRect(Skia.XYWHRect(l - 2, t - 2, rr - l + 4, b - t + 4), paint);
        }
      }
    }, { width, height });
  });

  const openCell = (index: number) => { if (albums[index]) onOpen(albums[index]); };

  const tapAt = (sx: number, sy: number) => {
    'worklet';
    const w = wall.get();
    const [zx, zy] = [sx - width / 2, sy - height / 2];
    const bend = bendAt(w.speed);
    let [fx, fy] = [zx, zy];
    for (let k = 0; k < 6; k++) {
      const [nx, ny] = [fx / (width / 2), fy / (height / 2)];
      const f = 1 + bend * (nx * nx + ny * ny) * 0.5;
      fx = zx / f;
      fy = zy / f;
    }
    const x = fx / w.scale + w.x;
    const y = fy / w.scale + w.y;
    const c = Math.round(x / px);
    const r = Math.round((y - (mod(c, 2) === 1 ? py / 2 : 0)) / py);
    const p = cellCenter(c, r);
    if (!count || Math.abs(x - p.x) > tw / 2 || Math.abs(y - p.y) > th / 2) return;
    scheduleOnRN(openCell, layerAt(c, r));
  };

  const pan = Gesture.Pan()
    .minDistance(0)
    .maxPointers(1)
    .onBegin(() => {
      wall.set({ ...wall.get(), held: true, vx: 0, vy: 0, moved: 0, movedAt: clock() });
    })
    .onChange((e) => {
      const w = wall.get();
      const now = clock();
      const dt = Math.max(1, now - w.movedAt) / 1000;
      wall.set({
        ...w,
        x: w.x - e.changeX / w.scale,
        y: w.y - e.changeY / w.scale,
        vx: w.vx * 0.6 + (e.changeX / w.scale / dt) * 0.4,
        vy: w.vy * 0.6 + (e.changeY / w.scale / dt) * 0.4,
        moved: w.moved + Math.hypot(e.changeX, e.changeY),
        movedAt: now,
      });
    })
    .onFinalize((e) => {
      const w = wall.get();
      const tapped = w.moved < 6;
      const paused = clock() - w.movedAt > 80;
      wall.set({ ...w, held: false, vx: tapped || paused ? 0 : w.vx, vy: tapped || paused ? 0 : w.vy });
      if (tapped) tapAt(e.x, e.y);
    });

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill} accessibilityLabel={`Wall of ${count} albums. Drag to look around, tap to open.`}>
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Picture picture={picture} /></Canvas>
      </View>
    </GestureDetector>
  );
}
