import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AssetImage } from '@/components/ui/AssetImage';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { MONTHS, MONTH_NAMES, formatBytes, type YearGroup } from '@/lib/media';
import { display, yearColor } from '@/theme/palette';

const ROWS = [0, 4, 8];
const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;

/** What the selected year holds, shown beside the wheel when the window is wide. */
export function YearOverview({ group, text, muted, cleanUpMonth, onOpen, onCleanUp }: {
  group: YearGroup; text: string; muted: string;
  /** Opens the calendar, at a month when one was tapped. */
  onOpen: (month?: number) => void;
  /** The month Clean Up starts with. */
  cleanUpMonth: number;
  onCleanUp: () => void;
}) {
  const color = yearColor(group.year);
  const videos = group.assets.filter((a) => a.mediaType === 'video').length;
  const photos = group.assets.length - videos;
  const facts = [photos && plural(photos, 'photo'), videos && plural(videos, 'video'), `about ${formatBytes(group.estBytes)}`];
  return (
    <Animated.View key={group.year} entering={FadeIn.duration(220)} style={styles.root}>
      <View style={styles.head}>
        <Text allowFontScaling={false} style={[styles.year, { color: text }]}>{group.year}</Text>
        <Text numberOfLines={1} style={[styles.facts, { color: muted }]}>{facts.filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={styles.grid}>
        {ROWS.map((from) => (
          <View key={from} style={styles.row}>
            {MONTHS.slice(from, from + 4).map((name, i) => {
              const month = from + i + 1;
              const assets = group.months.get(month);
              const cover = assets?.find((a) => a.isFavorite) ?? assets?.[0];
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={`${MONTH_NAMES[month - 1]}, ${plural(assets?.length ?? 0, 'item')}`}
                  disabled={!cover}
                  onPress={() => onOpen(month)}
                  style={({ pressed }) => [styles.tile, { backgroundColor: `${color}24` }, pressed && { opacity: 0.75 }]}>
                  {cover ? <AssetImage asset={cover} labelSize={11} /> : null}
                  {cover ? <View style={styles.scrim} /> : null}
                  <View style={styles.caption}>
                    <Text allowFontScaling={false} style={[styles.month, { color: cover ? '#FFFFFF' : muted }]}>{name}</Text>
                    {assets ? <Text allowFontScaling={false} style={styles.count}>{assets.length}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        <GlassButton label={`Open ${group.year}`} onPress={() => onOpen()} style={styles.action}>
          <Icon name="book" size={19} />
          <Text style={[styles.actionText, { color: text }]}>Open Calendar</Text>
        </GlassButton>
        <GlassButton label={`Clean up ${MONTH_NAMES[cleanUpMonth - 1]}`} onPress={onCleanUp} style={styles.action}>
          <Icon name="sparkles" size={18} />
          <Text style={[styles.actionText, { color: text }]}>Clean Up {MONTH_NAMES[cleanUpMonth - 1]}</Text>
        </GlassButton>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: 18 },
  // Leaves room for the settings button on the same row.
  head: { height: 60, justifyContent: 'center', paddingRight: 64 },
  year: { fontFamily: display, fontSize: 38, lineHeight: 42, includeFontPadding: false },
  facts: { fontSize: 14 },
  grid: { flex: 1, gap: 10 },
  row: { flex: 1, flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderRadius: 14, overflow: 'hidden', justifyContent: 'flex-end' },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundImage: 'linear-gradient(0deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 50%)',
  },
  caption: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 9, paddingBottom: 7,
  },
  month: { fontSize: 13, fontWeight: '700', letterSpacing: 0.4 },
  count: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 12 },
  action: { height: 52, borderRadius: 26, paddingHorizontal: 20 },
  actionText: { fontSize: 16, fontWeight: '600' },
});
