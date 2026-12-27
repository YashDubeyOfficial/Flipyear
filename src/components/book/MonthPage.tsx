import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AssetImage } from '@/components/ui/AssetImage';
import { MONTHS, type PhotoAsset } from '@/lib/media';
import { monthColor } from '@/theme/palette';

export type Side = 'left' | 'right';
const WEEKDAYS = ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su'];

/** All page measurements derive from the book unit `b`, so a page scales as one piece. */
export function pageGeometry(b: number, year: number, month: number) {
  const half = b * 0.427;
  const inset = b * 0.054;
  const col = (half * 2 - inset * 2) / 7;
  const pad = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Monday first
  const days = new Date(year, month, 0).getDate();
  const rows = Math.max(5, Math.ceil((pad + days) / 7));
  const gridTop = b * 0.191;
  const row = (b * 0.366) / rows;
  return {
    half, inset, col, row, rows, pad, days, gridTop, height: b * 0.58, radius: b * 0.068,
    cell: (day: number) => {
      const i = pad + day - 1;
      return { left: inset + (i % 7) * col, top: gridTop + Math.floor(i / 7) * row, width: col, height: row };
    },
  };
}

/** The day under a point on a spread, measured from its spine and its middle, or null. */
export function dayAt(g: ReturnType<typeof pageGeometry>, x: number, y: number) {
  const col = Math.floor((g.half + x - g.inset) / g.col);
  const row = Math.floor((y + g.height / 2 - g.gridTop) / g.row);
  const day = row * 7 + col - g.pad + 1;
  return col >= 0 && col < 7 && row >= 0 && row < g.rows && day >= 1 && day <= g.days ? day : null;
}

/** First photo of each day. */
export function photosByDay(assets: PhotoAsset[]) {
  const map = new Map<number, PhotoAsset>();
  for (const a of assets) {
    const current = map.get(a.day);
    if (!current || (!current.isFavorite && a.isFavorite)) map.set(a.day, a);
  }
  return map;
}

/** One half of a calendar spread, clipped at the spine. */
export const PageHalf = memo(function PageHalf({ side, year, month, b, photos }: {
  side: Side; year: number; month: number; b: number; photos?: Map<number, PhotoAsset>;
}) {
  const g = pageGeometry(b, year, month);
  const color = monthColor(month);
  const left = side === 'left';
  const spine = g.half;
  // The Thursday column straddles the spine, so both halves draw it.
  const inHalf = (x: number, w: number) => (left ? x < spine : x + w > spine);
  const corner = left
    ? { borderTopLeftRadius: g.radius, borderBottomLeftRadius: g.radius }
    : { borderTopRightRadius: g.radius, borderBottomRightRadius: g.radius };

  const cells = [];
  for (let i = 0; i < g.rows * 7; i++) {
    const c = i % 7;
    const x = g.inset + c * g.col;
    if (!inHalf(x, g.col)) continue;
    const day = i - g.pad + 1;
    const valid = day >= 1 && day <= g.days;
    const photo = valid ? photos?.get(day) : undefined;
    cells.push(
      <View
        key={i}
        style={[styles.cell, { left: x, top: g.gridTop + Math.floor(i / 7) * g.row, width: g.col, height: g.row }]}>
        {photo ? (
          <AssetImage asset={photo} cachePolicy="memory" labelSize={b * 0.02} />
        ) : null}
        {valid ? (
          <Text
            allowFontScaling={false}
            style={[
              styles.day, { fontSize: b * 0.0235, right: b * 0.008, top: b * 0.004 },
              c >= 5 && styles.weekend, photo && styles.dayOnPhoto,
            ]}>
            {day}
          </Text>
        ) : null}
      </View>,
    );
  }

  return (
    <View style={[styles.page, { width: g.half, height: g.height }, corner]}>
      <View style={{ position: 'absolute', left: left ? 0 : -spine, top: 0, width: spine * 2, height: g.height }}>
        {left ? (
          <View style={[styles.title, { left: g.inset - b * 0.004, top: b * 0.052, height: b * 0.09, gap: b * 0.012 }]}>
            <Text allowFontScaling={false} style={{ fontWeight: '700', color, fontSize: b * 0.077 }}>
              {MONTHS[month - 1]}
            </Text>
            <Text allowFontScaling={false} style={[styles.year, { color, fontSize: b * 0.029 }]}>{year}</Text>
          </View>
        ) : (
          <Text
            allowFontScaling={false}
            style={[styles.number, { color, right: g.inset, top: b * 0.062, fontSize: b * 0.062 }]}>
            {String(month).padStart(2, '0')}
          </Text>
        )}
        {MONTHS.map((m, i) => {
          const w = b * 0.036;
          const x = b * (0.304 + i * 0.0337);
          return inHalf(x, w) ? (
            <Text
              key={m}
              allowFontScaling={false}
              style={[
                styles.mini, { left: x, top: b * 0.1, width: w, fontSize: b * 0.0115 },
                i === month - 1 && { color, opacity: 1 },
              ]}>
              {m}
            </Text>
          ) : null;
        })}
        {WEEKDAYS.map((d, i) => {
          const x = g.inset + i * g.col;
          return inHalf(x, g.col) ? (
            <View
              key={d}
              style={[
                styles.weekday,
                { left: x + b * 0.002, top: b * 0.155, width: g.col - b * 0.004, height: b * 0.031, borderRadius: b * 0.008 },
                { backgroundColor: `${color}2B` },
              ]}>
              <Text allowFontScaling={false} style={{ color, fontSize: b * 0.0195, fontWeight: '600' }}>{d}</Text>
            </View>
          ) : null;
        })}
        {cells}
      </View>
      <View style={[StyleSheet.absoluteFill, left ? styles.creaseLeft : styles.creaseRight]} pointerEvents="none" />
    </View>
  );
});

/** Solid cover half with the year printed across the spine. */
export const CoverHalf = memo(function CoverHalf({ side, year, b, color }: {
  side: Side; year: number; b: number; color: string;
}) {
  const half = b * 0.427;
  const r = b * 0.068;
  const left = side === 'left';
  return (
    <View
      style={[
        styles.page, { width: half, height: b * 0.58, backgroundColor: color },
        left ? { borderTopLeftRadius: r, borderBottomLeftRadius: r } : { borderTopRightRadius: r, borderBottomRightRadius: r },
      ]}>
      <View style={[styles.coverText, { left: left ? 0 : -half, width: half * 2 }]}>
        <Text allowFontScaling={false} style={{ fontWeight: '700', color: 'rgba(255,255,255,0.86)', fontSize: b * 0.2 }}>
          {year}
        </Text>
      </View>
      <View style={[StyleSheet.absoluteFill, left ? styles.creaseLeft : styles.creaseRight]} pointerEvents="none" />
    </View>
  );
});

const styles = StyleSheet.create({
  page: { backgroundColor: '#FFFFFF', overflow: 'hidden' },
  title: { position: 'absolute', flexDirection: 'row', alignItems: 'baseline' },
  year: { opacity: 0.6, fontWeight: '700' },
  number: { position: 'absolute', fontWeight: '700' },
  mini: { position: 'absolute', textAlign: 'center', color: '#8E8A92', opacity: 0.75, fontWeight: '700' },
  weekday: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  cell: {
    position: 'absolute', overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(70,50,60,0.16)',
  },
  day: { position: 'absolute', color: '#4A464C', fontWeight: '600', fontVariant: ['tabular-nums'] },
  weekend: { color: '#D8595C' },
  dayOnPhoto: {
    color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 },
  },
  coverText: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  creaseLeft: { backgroundImage: 'linear-gradient(270deg, rgba(0,0,0,0.09) 0%, rgba(0,0,0,0.03) 4%, rgba(0,0,0,0) 14%)' },
  creaseRight: { backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.015) 4%, rgba(0,0,0,0) 10%)' },
});
