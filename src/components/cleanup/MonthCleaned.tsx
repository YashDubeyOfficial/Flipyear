import { makeImageFromView } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';

import { GlassButton, Icon } from '@/components/ui/Chrome';
import { PageHalf, pageGeometry, photosByDay } from '@/components/book/MonthPage';
import { MONTH_NAMES, formatBytes, type PhotoAsset } from '@/lib/media';
import { HAS_BIN } from '@/lib/bin';
import { monthColor } from '@/theme/palette';
import { useStage } from '@/hooks/useStage';
import { useTheme } from '@/theme/themes';

const FLY_MS = 560;
const FLY_GAP = 42;
const PHOTO_BYTES = 3 * 1024 * 1024;
const roomFor = (n: number) => `Room for about ${n} more ${n === 1 ? 'photo' : 'photos'}`;

/** A photo that drops from off screen into its calendar day. */
function FlyingPhoto({ uri, order, cell, reach }: {
  uri: string; order: number; reach: number;
  cell: { left: number; top: number; width: number; height: number };
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(380 + order * FLY_GAP, withTiming(1, { duration: FLY_MS, easing: Easing.out(Easing.cubic) })));
  }, [order, t]);
  const from = order % 3 === 0 ? -1 : 1;
  const sway = ((order * 53) % 90) - 45;
  const style = useAnimatedStyle(() => {
    const left = 1 - t.get();
    return {
      opacity: t.get() === 0 ? 0 : 1,
      borderRadius: left * 5,
      transform: [
        { translateX: sway * left * 1.6 },
        { translateY: from * reach * left },
        { rotateZ: `${sway * 0.4 * left}deg` },
        { scale: 1 + left * 2.4 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.flying, cell, { zIndex: 100 - order }, style]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
    </Animated.View>
  );
}

function FadeText({ text, size }: { text: string; size: number }) {
  const chars = text.split('');
  return (
    <View style={{ flexDirection: 'row' }}>
      {chars.map((ch, i) => (
        <Text
          key={i}
          allowFontScaling={false}
          style={{
            fontWeight: '700', fontSize: size, includeFontPadding: false,
            color: interpolateColor(i / Math.max(1, chars.length - 1), [0, 0.55, 1], ['#F0B9F2', '#B9A6FF', '#8FC4FF']) as string,
          }}>
          {ch}
        </Text>
      ))}
    </View>
  );
}

export function MonthCleaned({ year, month, photos, bytes, onClose, onKeepCleaning }: {
  year: number; month: number;
  /** What is left in the month after cleaning. */
  photos: PhotoAsset[];
  bytes: number;
  onClose: () => void; onKeepCleaning: () => void;
}) {
  const stage = useStage();
  const c = useTheme();
  const { box, edge, height } = stage;
  const u = Math.min(box.w, (height - edge.top - 58 - edge.bottom - 156) / 1.33, 560);
  const cardW = u * 0.89;
  const cardH = u * 1.33;
  const b = (u * 0.75) / 0.854;
  const g = pageGeometry(b, year, month);
  const color = monthColor(month);
  const name = MONTH_NAMES[month - 1];
  const cardTop = edge.top + 58;
  const calTop = u * 0.1;

  const byDay = useMemo(() => photosByDay(photos), [photos]);
  const days = useMemo(() => [...byDay.keys()].sort((x, y) => x - y), [byDay]);
  const landed = 380 + days.length * FLY_GAP + FLY_MS;
  const [settled, setSettled] = useState(false);
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  const page = useSharedValue(0);
  const stamp = useSharedValue(0);
  const card = useSharedValue(0);
  useEffect(() => {
    page.set(withTiming(1, { duration: 280 }));
    stamp.set(withDelay(landed + 180, withSpring(1, { damping: 15, stiffness: 260 })));
    card.set(withDelay(landed + 1100, withSpring(1, { damping: 22, stiffness: 130 })));
    const thump = setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), landed + 260);
    const done = setTimeout(() => setSettled(true), landed + 1200);
    return () => { clearTimeout(thump); clearTimeout(done); };
    // The sequence plays once, for the month it was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The calendar starts large in the middle of the screen, then settles into the card.
  const lift = height * 0.515 - (cardTop + calTop + g.height / 2);
  const calendarStyle = useAnimatedStyle(() => {
    const away = 1 - card.get();
    return {
      opacity: page.get(),
      transform: [{ translateY: lift * away }, { scale: (1 + 0.24 * away) * (0.96 + 0.04 * page.get()) }],
    };
  });
  const cardStyle = useAnimatedStyle(() => ({ opacity: card.get() }));
  const footStyle = useAnimatedStyle(() => ({
    opacity: card.get(), transform: [{ translateY: (1 - card.get()) * 24 }],
  }));
  const stampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, stamp.get() * 1.4),
    transform: [{ rotateZ: '-11deg' }, { scale: 2 - stamp.get() }],
  }));

  const share = async () => {
    try {
      const image = await makeImageFromView(cardRef as unknown as Parameters<typeof makeImageFromView>[0]);
      if (!image) throw new Error('empty snapshot');
      const file = new File(Paths.cache, `${name}-${year}-cleaned.png`);
      file.create({ overwrite: true });
      file.write(image.encodeToBytes());
      await Sharing.shareAsync(file.uri, { mimeType: 'image/png' });
    } catch {
      Alert.alert('Could not share', 'The card image could not be created. Please try again.');
    }
  };

  const strip = photos.filter((p) => p.mediaType === 'image').slice(0, 5);
  const stripW = u * 0.17;
  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <View
        ref={cardRef}
        collapsable={false}
        style={{ position: 'absolute', top: cardTop, left: box.x + (box.w - cardW) / 2, width: cardW, height: cardH }}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.card, { borderRadius: u * 0.08 }, cardStyle]}>
          <Text allowFontScaling={false} style={[styles.brand, { top: u * 0.035, left: u * 0.07, fontSize: u * 0.032 }]}>
            Flipsy
          </Text>
          <View style={[styles.copy, { top: calTop + g.height + u * 0.045 }]}>
            <Text allowFontScaling={false} style={{ fontWeight: '700', color: '#FFFFFF', fontSize: u * 0.054 }}>
              {name} Cleaned Up
            </Text>
            <FadeText text={formatBytes(bytes)} size={u * 0.13} />
            <Text allowFontScaling={false} style={[styles.room, { fontSize: u * 0.031 }]}>
              {roomFor(Math.max(1, Math.round(bytes / PHOTO_BYTES)))}
            </Text>
          </View>
          <View style={[styles.strip, { bottom: u * 0.075 }]}>
            {strip.map((p, i) => (
              <Image
                key={p.id}
                source={{ uri: p.id }}
                contentFit="cover"
                style={{
                  width: stripW, height: stripW * 1.36, borderRadius: u * 0.024, marginHorizontal: -u * 0.006,
                  transform: [{ rotateZ: `${[-7, 5, -3, 6, -4][i]}deg` }, { translateY: [4, -3, 3, -4, 2][i] }],
                }}
              />
            ))}
          </View>
        </Animated.View>

        <Animated.View
          style={[
            { position: 'absolute', top: calTop, left: (cardW - g.half * 2) / 2, width: g.half * 2, height: g.height },
            calendarStyle,
          ]}>
          <View style={{ flexDirection: 'row' }}>
            <PageHalf side="left" year={year} month={month} b={b} photos={settled ? byDay : undefined} />
            <PageHalf side="right" year={year} month={month} b={b} photos={settled ? byDay : undefined} />
          </View>
          {settled ? null : days.map((day, i) => (
            <FlyingPhoto key={day} uri={byDay.get(day)!.id} order={i} cell={g.cell(day)} reach={height * 0.62} />
          ))}
          <Animated.View
            style={[
              styles.stamp,
              { width: b * 0.23, height: b * 0.23, right: b * 0.03, bottom: b * 0.02, borderColor: color, borderRadius: b },
              stampStyle,
            ]}>
            <View style={[styles.stampRing, { borderColor: color }]} />
            <Text
              allowFontScaling={false}
              numberOfLines={2}
              adjustsFontSizeToFit
              style={{ fontWeight: '700', color, fontSize: b * 0.036, textAlign: 'center', width: b * 0.2 }}>
              {name}{'\n'}Cleaned
            </Text>
          </Animated.View>
        </Animated.View>
      </View>

      <Animated.View
        pointerEvents={settled ? 'box-none' : 'none'}
        style={[styles.foot, { left: edge.left, right: edge.right, bottom: edge.bottom }, footStyle]}>
        <GlassButton label="Keep cleaning" onPress={onKeepCleaning} style={{ paddingHorizontal: 20 }}>
          <Icon name="undo" size={17} />
          <Text style={[styles.buttonText, { color: c.text }]}>Keep Cleaning</Text>
        </GlassButton>
        {HAS_BIN ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/bin')}>
            <Text style={[styles.note, { color: c.muted }]}>
              {Platform.OS === 'ios' ? 'Empty Recently Deleted in Photos to free up the space. ' : 'Empty the bin to free up the space. '}
              <Text style={{ color: c.text, fontWeight: '600' }}>Open bin</Text>
            </Text>
          </Pressable>
        ) : <Text style={[styles.note, { color: c.muted }]}>Deleted from your phone, so the space is free now</Text>}
        <Pressable
          accessibilityRole="button"
          onPress={share}
          style={({ pressed }) => [styles.share, { backgroundColor: c.action }, pressed && { opacity: 0.8 }]}>
          <Text style={[styles.shareText, { color: c.onAction }]}>Share</Text>
        </Pressable>
      </Animated.View>

      <View style={{ position: 'absolute', top: edge.top, right: edge.right }}>
        <GlassButton label="Close" onPress={onClose}><Icon name="close" size={18} /></GlassButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  flying: { position: 'absolute', overflow: 'hidden', backgroundColor: '#DDDDDD' },
  card: {
    overflow: 'hidden', backgroundColor: '#0E0E0F',
    backgroundImage: 'linear-gradient(165deg, #6B6B6E 0%, #2B2B2D 26%, #101011 60%, #0B0B0C 100%)',
  },
  brand: { position: 'absolute', color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  copy: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  room: { color: 'rgba(255,255,255,0.5)', marginTop: 4 },
  strip: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center' },
  stamp: {
    position: 'absolute', zIndex: 200, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.78)',
  },
  stampRing: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2, borderWidth: 1, borderRadius: 999 },
  foot: { position: 'absolute', alignItems: 'center', gap: 12 },
  buttonText: { fontWeight: '600', fontSize: 15 },
  note: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  share: {
    alignSelf: 'center', width: '100%', maxWidth: 460, height: 54, borderRadius: 27,
    alignItems: 'center', justifyContent: 'center',
  },
  shareText: { fontSize: 16, fontWeight: '600' },
});
