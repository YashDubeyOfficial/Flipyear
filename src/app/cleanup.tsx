import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ArcWheel, type ArcItem } from '@/components/ui/ArcWheel';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { MonthCleaned } from '@/components/cleanup/MonthCleaned';
import { PhotoTile, tileSize } from '@/components/cleanup/PhotoTile';
import { FAN_CLOSE_MS, SimilarFan } from '@/components/cleanup/SimilarFan';
import { SwipeCard } from '@/components/cleanup/SwipeCard';
import { SwipeDeck } from '@/components/cleanup/SwipeDeck';
import { MONTH_NAMES, formatBytes, sumBytes, useLibrary, type PhotoAsset } from '@/lib/media';
import { HAS_BIN, moveToBin } from '@/lib/bin';
import { useAppCovered } from '@/lib/lock';
import { useSettings } from '@/lib/settings';
import { bestOf, dayLabel, useSimilarGroups, type PhotoGroup } from '@/lib/similar';
import { countLabel } from '@/engine/albums';
import { useStage } from '@/hooks/useStage';
import { useShake } from '@/hooks/useShake';
import { useTheme } from '@/theme/themes';

type SortMode = 'date' | 'size' | 'suggested' | 'favorites';
const SORTS: { key: SortMode; label: string }[] = [
  { key: 'date', label: 'By Date' },
  { key: 'size', label: 'By Size' },
  { key: 'suggested', label: 'Suggested' },
  { key: 'favorites', label: 'Favorites' },
];
const CARD_X = 0.662;
const NONE: PhotoAsset[] = [];

/** `kept` are the shots that stay when the rest of their stack is set aside. */
type Step = { kind: 'delete' | 'keep'; ids: string[]; kept?: string[] };

const suggested = (g: PhotoGroup) =>
  Number(g.assets.length > 1 || g.assets.some((a) => a.isScreenshot || a.isScreenRecording));

function sortGroups(groups: PhotoGroup[], sort: SortMode) {
  const size = (g: PhotoGroup) => sumBytes(g.assets);
  const favorite = (g: PhotoGroup) => Number(g.assets.some((a) => a.isFavorite));
  switch (sort) {
    case 'size': return [...groups].sort((a, b) => size(b) - size(a));
    case 'favorites': return [...groups].sort((a, b) => favorite(b) - favorite(a));
    case 'suggested': return [...groups].sort((a, b) => suggested(b) - suggested(a) || size(b) - size(a));
    default: return groups;
  }
}

export default function Cleanup() {
  const params = useLocalSearchParams<{ year: string; month: string }>();
  const year = Number(params.year);
  const month = Number(params.month);
  const { years, removeAssets } = useLibrary();
  const tinder = useSettings((s) => s.tinderDelete);
  const stage = useStage();
  const c = useTheme();
  const { unit: u, edge } = stage;

  const covered = useAppCovered((s) => s.covered);
  const [sort, setSort] = useState<SortMode>('date');
  const [sortOpen, setSortOpen] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [fan, setFan] = useState<{ key: string; closing: boolean } | null>(null);
  const [done, setDone] = useState<number | null>(null);

  const spread = useSharedValue(0);
  const pull = useSharedValue(0);

  const monthAssets = useMemo(
    () => years.find((y) => y.year === year)?.months.get(month) ?? NONE,
    [years, year, month],
  );
  const { groups, ready } = useSimilarGroups(monthAssets);
  const setAside = useMemo(() => {
    const ids = new Set(steps.filter((s) => s.kind === 'delete').flatMap((s) => s.ids));
    return monthAssets.filter((a) => ids.has(a.id));
  }, [monthAssets, steps]);
  const queue = useMemo(() => {
    const gone = new Set(steps.flatMap((s) => [...s.ids, ...(s.kept ?? [])]));
    const left = groups
      .map((g) => ({ key: g.key, assets: g.assets.filter((a) => !gone.has(a.id)) }))
      .filter((g) => g.assets.length);
    return sortGroups(left, sort);
  }, [groups, steps, sort]);

  const fanGroup = fan ? queue.find((g) => g.key === fan.key) : undefined;

  const items = useMemo<ArcItem[]>(
    () =>
      queue.map((g) => {
        const best = bestOf(g.assets, picks[g.key]);
        const many = g.assets.length > 1;
        return {
          key: g.key,
          // The opened stack lies over its date, which the back button shows as well.
          label: fan?.key === g.key ? '' : dayLabel(best),
          sublabel: fan?.key === g.key ? '' : many ? `${g.assets.length} similar` : formatBytes(sumBytes(g.assets)),
          ...tileSize(best, u),
        };
      }),
    [queue, picks, fan?.key, u],
  );

  const act = (kind: Step['kind'], ids: string[], kept?: string[]) => setSteps((s) => [...s, { kind, ids, kept }]);
  const undo = () => setSteps((s) => s.slice(0, -1));
  useShake(steps.length > 0 && done === null, undo);

  const deleting = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const openFan = (key: string) => {
    clearTimeout(closeTimer.current);
    setFan({ key, closing: false });
    spread.set(withTiming(1, { duration: 320 }));
  };
  const closeFan = () => {
    if (!fan || fan.closing) return;
    setFan({ key: fan.key, closing: true });
    spread.set(withTiming(0, { duration: FAN_CLOSE_MS }));
    closeTimer.current = setTimeout(() => setFan(null), FAN_CLOSE_MS);
  };
  const deleteInFan = (id: string) => {
    act('delete', [id]);
    if (fanGroup && fanGroup.assets.length <= 2) closeFan();
  };

  const runDelete = async () => {
    if (deleting.current) return;
    deleting.current = true;
    const bytes = sumBytes(setAside);
    const ids = setAside.map((a) => a.id);
    try {
      await moveToBin(setAside);
    } catch {
      Alert.alert('Nothing was deleted', 'Your picks are still set aside.');
      return;
    } finally {
      deleting.current = false;
    }
    removeAssets(ids);
    setSteps((s) => s.flatMap((x): Step[] => (x.kind === 'keep' ? [x] : x.kept ? [{ kind: 'keep', ids: x.kept }] : [])));
    setDone(bytes);
  };
  const confirmDelete = () => {
    // iOS and Android 11+ show their own confirmation; older Android does not.
    if (Platform.OS === 'android' && !HAS_BIN) {
      Alert.alert(`Delete ${countLabel(setAside.length)}?`, 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: runDelete },
      ]);
    } else {
      runDelete();
    }
  };

  const edgeStyle = useAnimatedStyle(() => ({ opacity: pull.get() }));
  const trashStyle = useAnimatedStyle(() => ({
    opacity: pull.get(), transform: [{ scale: 0.7 + pull.get() * 0.3 }],
  }));

  if (done !== null) {
    return (
      <MonthCleaned
        year={year}
        month={month}
        photos={monthAssets}
        bytes={done}
        onClose={() => router.back()}
        onKeepCleaning={() => setDone(null)}
      />
    );
  }

  const renderCard = (index: number, active: boolean) => {
    const g = queue[index];
    const best = bestOf(g.assets, picks[g.key]);
    const spares = g.assets.filter((a) => a.id !== best.id);
    return (
      <SwipeCard
        enabled={active && !fan}
        unit={u}
        exitDistance={stage.width}
        radius={u * 0.035}
        pull={pull}
        resetKey={g.assets.length}
        behind={
          spares.length ? (
            <>
              {spares.slice(0, 2).map((a, i) => (
                <View
                  key={a.id}
                  style={[
                    StyleSheet.absoluteFill,
                    { opacity: 0.45, transform: [{ translateX: (i ? -1 : 1) * u * 0.012 }, { rotateZ: i ? '-4deg' : '4deg' }] },
                  ]}>
                  <PhotoTile asset={a} unit={u} />
                </View>
              ))}
            </>
          ) : undefined
        }
        onDelete={() => act('delete', spares.length ? spares.map((a) => a.id) : [best.id])}>
        <PhotoTile asset={best} unit={u} starred={spares.length > 0 || best.isFavorite} count={spares.length ? g.assets.length : undefined} />
      </SwipeCard>
    );
  };

  const deleteButton = setAside.length ? (
    <GlassButton label={`Delete ${countLabel(setAside.length)}`} onPress={confirmDelete} style={[styles.delete, tinder && styles.deleteCompact]}>
      <Text style={[styles.deleteText, { color: c.danger }]}>Delete {setAside.length}</Text>
      <Text style={[styles.deleteSize, { color: c.muted }]}>about {formatBytes(sumBytes(setAside))}</Text>
    </GlassButton>
    ) : null;

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      {!ready ? (
        <View style={[styles.empty, { paddingRight: 32 + stage.insets.right }]}>
          <ActivityIndicator color={c.text} />
          <Text style={[styles.emptyText, { marginTop: 14, color: c.muted }]}>Looking for similar photos…</Text>
        </View>
      ) : tinder && queue.length ? (
        <SwipeDeck
          stage={stage}
          groups={queue}
          total={monthAssets.length}
          picks={picks}
          canUndo={steps.length > 0}
          onVerdict={act}
          onPick={(key, id) => setPicks((p) => ({ ...p, [key]: id }))}
          onUndo={undo}
        />
      ) : queue.length ? (
        <ArcWheel
          items={items}
          stage={stage}
          cardX={CARD_X}
          labelColor={c.text}
          bg={c.bg}
          fadeTop={fan ? undefined : edge.top + 72}
          fadeBottom={steps.length && !fan ? edge.bottom + 130 : 0}
          spread={spread}
          hiddenKey={fan?.key}
          locked={!!fan}
          onPressSelected={(i) => { if (queue[i].assets.length > 1) openFan(queue[i].key); }}
          renderCard={renderCard}
        />
      ) : (
        <View style={[styles.empty, { paddingRight: 32 + stage.insets.right }]}>
          <Text style={[styles.emptyText, { color: c.muted }]}>
            {monthAssets.length ? `That is everything in ${MONTH_NAMES[month - 1]}.` : `No photos in ${MONTH_NAMES[month - 1]} ${year}.`}
          </Text>
        </View>
      )}

      {fan && fanGroup && !tinder ? (
        <SimilarFan
          assets={fanGroup.assets}
          bestId={bestOf(fanGroup.assets, picks[fan.key]).id}
          stage={stage}
          cardX={CARD_X}
          closing={fan.closing}
          pull={pull}
          onStar={(id) => setPicks((p) => ({ ...p, [fan.key]: id }))}
          onDelete={deleteInFan}
        />
      ) : null}

      <Animated.View pointerEvents="none" style={[styles.redEdge, { width: stage.insets.right + u * 0.3, backgroundImage: c.dangerEdge }, edgeStyle]} />
      <Animated.View pointerEvents="none" style={[styles.trash, { right: edge.right - 4, top: stage.centerY - 13 }, trashStyle]}>
        <Icon name="trash" size={26} />
      </Animated.View>

      <View style={{ position: 'absolute', left: edge.left, top: edge.top }}>
        <GlassButton
          label="Back"
          onPress={() => (fan ? closeFan() : router.back())}
          style={{ paddingLeft: 12, paddingRight: 17 }}>
          <Icon name="back" size={17} />
          <Text style={[styles.pillText, { color: c.text }]}>{fanGroup ? dayLabel(fanGroup.assets[0]) : year}</Text>
        </GlassButton>
      </View>
      {fan ? null : (
        <View style={{ position: 'absolute', right: edge.right, top: edge.top, flexDirection: 'row', gap: 10 }}>
          {tinder ? deleteButton : null}
          <GlassButton label="Sort" onPress={() => setSortOpen(true)}><Icon name="sort" size={19} /></GlassButton>
        </View>
      )}

      {tinder && queue.length ? null : <View pointerEvents="box-none" style={[styles.foot, { right: edge.right, bottom: edge.bottom }]}>
        {fan && !fan.closing ? <Text style={[styles.hint, { color: c.muted }]}>Tap to star the best · drag right to delete</Text> : null}
        {steps.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Undo" hitSlop={10} onPress={undo} style={styles.undo}>
            <Icon name="shake" size={19} color={c.text} />
            <Text style={[styles.undoText, { color: c.text }]}>Shake to undo</Text>
          </Pressable>
        ) : null}
        {tinder ? null : deleteButton}
      </View>}

      <Modal
        visible={sortOpen && !covered}
        transparent
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setSortOpen(false)}>
        <Pressable accessible={false} style={styles.sheetWrap} onPress={() => setSortOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: c.sheet, marginTop: edge.top + 56, marginRight: edge.right }]}>
            {SORTS.map((s) => (
              <Pressable
                key={s.key}
                accessibilityRole="button"
                style={styles.sheetRow}
                onPress={() => { setSort(s.key); setSortOpen(false); }}>
                <Text style={[styles.sheetText, { color: c.text }]}>{s.label}</Text>
                {sort === s.key ? <Icon name="check" size={15} color={c.text} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { fontSize: 16, textAlign: 'center' },
  redEdge: { position: 'absolute', right: 0, top: 0, bottom: 0 },
  trash: { position: 'absolute' },
  pillText: { fontSize: 16, fontWeight: '600' },
  foot: { position: 'absolute', alignItems: 'flex-end', gap: 10 },
  hint: { fontSize: 13 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  undoText: { fontSize: 14, fontWeight: '600' },
  delete: { height: 54, borderRadius: 27, minWidth: 112, paddingHorizontal: 20, flexDirection: 'column', gap: 1 },
  deleteCompact: { height: 48, borderRadius: 24, minWidth: 100, paddingHorizontal: 16 },
  deleteText: { fontSize: 16, fontWeight: '700' },
  deleteSize: { fontSize: 11 },
  sheetWrap: { flex: 1, alignItems: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { borderRadius: 22, paddingVertical: 8, minWidth: 200 },
  sheetRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 13, paddingHorizontal: 18,
  },
  sheetText: { fontSize: 16 },
});
