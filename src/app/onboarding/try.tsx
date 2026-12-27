import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { PhotoTile, tileSize } from '@/components/cleanup/PhotoTile';
import { SwipeCard } from '@/components/cleanup/SwipeCard';
import { ArcWheel, type ArcItem } from '@/components/ui/ArcWheel';
import { MARGIN, OnboardingTitle, StepDashes, useOnboardingStage } from '@/components/onboarding/Frame';
import { Icon } from '@/components/ui/Chrome';
import { countLabel } from '@/engine/albums';
import type { Stage } from '@/hooks/useStage';
import {
  deleteAssets, formatBytes, storage, suggestedCandidates, sumBytes,
  useLibrary, type PhotoAsset,
} from '@/lib/media';
import { dayLabel } from '@/lib/similar';
import { display } from '@/theme/palette';
import { colors } from '@/theme/theme';

const CARD_X = 0.677;
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/**
 * "Try it now / Drag right to delete": the same photo wheel as cleanup, in its own area
 * below the title so nothing runs under it. Wide windows put the title beside the wheel.
 */
export default function TryDrag() {
  const { assets, removeAssets } = useLibrary();
  const { wide, ...full } = useOnboardingStage();
  const { box, edge } = full;
  const [seed, setSeed] = useState(0);
  const pull = useSharedValue(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [setAside, setSetAside] = useState<PhotoAsset[]>([]);
  const [detail, setDetail] = useState<PhotoAsset | null>(null);

  const deck = useMemo(() => {
    const pool = suggestedCandidates(assets).filter((a) => !setAside.some((s) => s.id === a.id));
    return [...pool]
      .sort((a, b) => ((a.createdAt + seed * 7919) % 104729) - ((b.createdAt + seed * 7919) % 104729))
      .slice(0, 16);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assets, seed, setAside.length]);

  const finish = () => {
    storage.set('onboarding.done', true);
    router.replace('/home');
  };

  const confirmDelete = () => {
    if (!setAside.length) return finish();
    Alert.alert(
      `Delete ${countLabel(setAside.length)}?`,
      `About ${formatBytes(sumBytes(setAside))}. ${Platform.OS === 'ios' ? 'They go to Recently Deleted first.' : 'They are removed from your phone for good.'}`,
      [
        { text: 'Keep them', style: 'cancel', onPress: finish },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              await deleteAssets(setAside.map((a) => a.id));
              removeAssets(setAside.map((a) => a.id));
            } catch { /* user declined system sheet */ }
            finish();
          },
        },
      ],
    );
  };

  // Sized so the cards above and below the middle one are in view too.
  const left = wide ? 0 : box.x;
  const right = full.insets.right;
  const w = Math.max(0, area.w - left - right);
  const u = Math.min(w, area.h / (wide ? 1.7 : 1.85), 560);
  const stage: Stage = {
    ...full, unit: u, originX: left + (w - u) / 2, centerY: area.h * (wide ? 0.5 : 0.47),
  };
  const items: ArcItem[] = deck.map((a) => ({
    key: a.id, label: dayLabel(a), sublabel: formatBytes(a.estBytes), ...tileSize(a, u),
  }));
  const setAsideOne = (a: PhotoAsset) => setSetAside((s) => [...s, a]);

  const title = (
    <View style={{ gap: 4 }}>
      <Text style={styles.kicker}>Try it now</Text>
      <OnboardingTitle>Drag right to delete</OnboardingTitle>
    </View>
  );
  const actions = (
    <Pressable
      accessibilityRole="button"
      style={styles.pillBtn}
      onPress={() => (setAside.length ? confirmDelete() : setSeed((s) => s + 1))}>
      <Text style={styles.pillBtnText}>{setAside.length ? 'Done' : 'Shuffle'}</Text>
      {setAside.length ? (
        <Text style={styles.count}>{setAside.length} set aside · {formatBytes(sumBytes(setAside))}</Text>
      ) : null}
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <View style={[styles.steps, { marginTop: edge.top, marginLeft: box.x, marginRight: right }]}>
        <StepDashes at={3} />
        <Pressable accessibilityRole="button" onPress={confirmDelete} hitSlop={14} style={styles.skip}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>
      {wide ? null : (
        <View style={{ paddingLeft: box.x + MARGIN, paddingRight: right + MARGIN, paddingTop: 10 }}>{title}</View>
      )}

      <View style={styles.main}>
        {wide ? <View style={[styles.side, { width: box.x + box.w * 0.42, paddingLeft: box.x + MARGIN * 1.5 }]}>{title}{actions}</View> : null}
        <View
          style={styles.wheel}
          onLayout={({ nativeEvent: { layout } }) => setArea({ w: layout.width, h: layout.height })}>
          {!deck.length ? (
            <Text style={styles.empty}>Nothing to clean. Nice library.</Text>
          ) : u > 0 ? (
            <ArcWheel
              key={seed}
              items={items}
              stage={stage}
              cardX={CARD_X}
              initial={Math.min(1, deck.length - 1)}
              bg={colors.bg}
              fadeTop={24}
              fadeBottom={wide ? 24 : edge.bottom + 76}
              onPressSelected={(i) => deck[i] && setDetail(deck[i])}
              renderCard={(i, active) => (
                <SwipeCard
                  enabled={active}
                  unit={u}
                  exitDistance={full.width}
                  radius={u * 0.035}
                  pull={pull}
                  resetKey={deck[i].id}
                  onDelete={() => setAsideOne(deck[i])}>
                  <PhotoTile asset={deck[i]} unit={u} />
                  {deck[i].isScreenshot ? <Text style={styles.pill}>Screenshot</Text> : null}
                </SwipeCard>
              )}
            />
          ) : null}
          {wide ? null : <View style={{ position: 'absolute', left: box.x + MARGIN, bottom: edge.bottom }}>{actions}</View>}
        </View>
      </View>

      <Modal visible={!!detail} transparent animationType="fade" supportedOrientations={['portrait', 'landscape']} onRequestClose={() => setDetail(null)}>
        <View style={[styles.detailRoot, { paddingRight: 24 + right }]}>
          {detail ? (
            <>
              <Text style={styles.detailTitle}>
                {MONTHS_SHORT[detail.month - 1]} {detail.day}
              </Text>
              <Text style={styles.detailSub}>{formatBytes(detail.estBytes)}</Text>
              <Image source={{ uri: detail.id }} style={styles.detailImg} contentFit="contain" />
              <View style={styles.detailRow}>
                <Pressable style={styles.detailBtn} onPress={() => setDetail(null)}>
                  <Icon name="check" size={17} />
                  <Text style={styles.detailBtnText}>Keep</Text>
                </Pressable>
                <Pressable
                  style={[styles.detailBtn, styles.deleteBtn]}
                  onPress={() => {
                    setAsideOne(detail);
                    setDetail(null);
                  }}>
                  <Icon name="trash" size={18} />
                  <Text style={styles.detailBtnText}>Delete</Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  steps: { justifyContent: 'center', minHeight: 24 },
  skip: { position: 'absolute', right: MARGIN },
  skipText: { color: 'rgba(255,255,255,0.6)', fontSize: 16, fontWeight: '500' },
  main: { flex: 1, flexDirection: 'row' },
  side: { justifyContent: 'center', gap: 34 },
  wheel: { flex: 1, overflow: 'hidden' },
  kicker: { color: 'rgba(255,255,255,0.68)', fontSize: 17 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: '45%' },
  pill: {
    position: 'absolute', bottom: 12, alignSelf: 'center', overflow: 'hidden',
    backgroundColor: 'rgba(28,28,30,0.82)', color: '#FFFFFF', fontSize: 12.5, fontWeight: '600',
    paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999,
  },
  pillBtn: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 10, backgroundColor: 'rgba(44,44,46,0.96)',
    borderRadius: 999, paddingHorizontal: 24, paddingVertical: 14,
  },
  pillBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  count: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  detailRoot: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', padding: 24, justifyContent: 'center' },
  detailTitle: { color: '#FFFFFF', fontFamily: display, fontSize: 30, textAlign: 'center' },
  detailSub: { color: 'rgba(255,255,255,0.55)', textAlign: 'center', marginBottom: 18, marginTop: 4 },
  detailImg: { width: '100%', height: '58%', borderRadius: 26 },
  detailRow: { flexDirection: 'row', gap: 12, marginTop: 22 },
  detailBtn: {
    flex: 1, backgroundColor: 'rgba(44,44,46,0.95)', borderRadius: 999,
    paddingVertical: 16, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  deleteBtn: { backgroundColor: '#D92B2B' },
  detailBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
