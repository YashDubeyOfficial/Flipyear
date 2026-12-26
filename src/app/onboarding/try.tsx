import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DragCard } from '@/components/DragCard';
import { GradientText } from '@/components/GradientText';
import { ProtractorWheel } from '@/components/ProtractorWheel';
import {
  deleteAssets, formatBytes, storage, suggestedCandidates, sumBytes,
  useLibrary, type PhotoAsset,
} from '@/lib/media';
import { hp, wp } from '@/lib/responsive';
import { colors, serif } from '@/lib/theme';

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/**
 * "Try it now / Drag right to delete" — frame-matched to the recording:
 * progress dashes, animated orange->green serif headline with green underline,
 * protractor wheel (date+size inner, photo cards outer), Shuffle/Skip pill,
 * tap selected card for detail with Keep/Delete.
 */
export default function TryDrag() {
  const { assets, removeAssets } = useLibrary();
  const { width } = useWindowDimensions();
  const [seed, setSeed] = useState(0);
  const [selected, setSelected] = useState(0);
  const [setAside, setSetAside] = useState<PhotoAsset[]>([]);
  const [detail, setDetail] = useState<PhotoAsset | null>(null);
  const cardW = Math.min(width * 0.34, 155);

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
      `Delete ${setAside.length} items?`,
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

  const items = deck.map((a, i) => ({
    key: a.id,
    label: `${a.month}.${String(a.day).padStart(2, '0')}`,
    sublabel: formatBytes(a.estBytes),
    card:
      i === selected ? (
        <DragCard asset={a} width={cardW} onSetAside={(x) => setSetAside((s) => [...s, x])} />
      ) : (
        <View style={[styles.card, { width: cardW, height: cardW * 1.42 }]}>
          <Image source={{ uri: a.id }} style={StyleSheet.absoluteFill} contentFit="cover" />
          {a.isScreenshot ? <Text style={styles.pill}>Screenshot</Text> : null}
          {a.mediaType === 'video' ? (
            <Text style={styles.pill}>▶ {Math.floor(a.durationSec / 60)}:{String(Math.round(a.durationSec % 60)).padStart(2, '0')}</Text>
          ) : null}
        </View>
      ),
  }));

  return (
    <View style={styles.root}>
      {/* Above the wheel, which fills the screen and would otherwise take the taps on Skip. */}
      <SafeAreaView style={{ flex: 1, zIndex: 1 }} pointerEvents="box-none">
        <View style={styles.dashes}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={[styles.dash, i < 4 && styles.dashOn]} />
          ))}
        </View>
        <View style={styles.head}>
          <View>
            <Text style={styles.kicker}>Try it now</Text>
            <GradientText text="Drag right to delete" style={styles.title} />
            <View style={styles.underline} />
          </View>
          <Pressable onPress={confirmDelete} hitSlop={12}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={StyleSheet.absoluteFill}>
        {deck.length ? (
          <ProtractorWheel
            items={items}
            cardW={cardW}
            cardH={cardW * 1.42}
            onSelect={setSelected}
            onPressSelected={(i) => deck[i] && setDetail(deck[i])}
          />
        ) : (
          <Text style={styles.empty}>Nothing to clean — nice library.</Text>
        )}
      </View>

      <SafeAreaView style={styles.footWrap} pointerEvents="box-none">
        <View style={styles.foot}>
          <Pressable
            style={styles.pillBtn}
            onPress={() => (setAside.length ? confirmDelete() : setSeed((s) => s + 1))}>
            <Text style={styles.pillBtnText}>{setAside.length ? 'Done' : 'Shuffle'}</Text>
          </Pressable>
          {setAside.length ? (
            <Text style={styles.count}>
              {setAside.length} set aside · {formatBytes(sumBytes(setAside))}
            </Text>
          ) : null}
        </View>
      </SafeAreaView>

      <Modal visible={!!detail} transparent animationType="fade" onRequestClose={() => setDetail(null)}>
        <View style={styles.detailRoot}>
          {detail ? (
            <>
              <Text style={styles.detailTitle}>
                {MONTHS_SHORT[detail.month - 1]} {detail.day}
              </Text>
              <Text style={styles.detailSub}>{formatBytes(detail.estBytes)}</Text>
              <Image source={{ uri: detail.id }} style={styles.detailImg} contentFit="cover" />
              <View style={styles.detailRow}>
                <Pressable style={styles.detailBtn} onPress={() => setDetail(null)}>
                  <Text style={styles.detailBtnText}>✓ Keep</Text>
                </Pressable>
                <Pressable
                  style={[styles.detailBtn, styles.deleteBtn]}
                  onPress={() => {
                    setSetAside((s) => [...s, detail]);
                    setDetail(null);
                  }}>
                  <Text style={styles.detailBtnText}>🗑 Delete</Text>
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
  root: { flex: 1, backgroundColor: '#000000' },
  dashes: { flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 8, marginBottom: 26 },
  dash: { width: 30, height: 3.5, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.28)' },
  dashOn: { backgroundColor: '#FFFFFF' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: wp(6.5) },
  kicker: { color: '#FFFFFF', fontFamily: serif, fontSize: 19, marginBottom: 3 },
  title: { fontFamily: serif, fontSize: 31, fontWeight: '800' },
  underline: { height: 3.5, borderRadius: 2, backgroundColor: '#1ED760', marginTop: 4, opacity: 0.85 },
  skip: { color: 'rgba(255,255,255,0.55)', fontSize: 16, marginTop: 26 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 320 },
  card: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#1C1C1E' },
  pill: {
    position: 'absolute', bottom: 12, alignSelf: 'center', overflow: 'hidden',
    backgroundColor: 'rgba(28,28,30,0.82)', color: '#FFFFFF', fontSize: 12.5, fontWeight: '600',
    paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999,
  },
  footWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: wp(4), paddingHorizontal: wp(6.5), paddingBottom: hp(1.7) },
  pillBtn: { backgroundColor: 'rgba(44,44,46,0.92)', borderRadius: 999, paddingHorizontal: 24, paddingVertical: 13 },
  pillBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  count: { color: 'rgba(255,255,255,0.55)', fontSize: 13 },
  detailRoot: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', padding: 24, justifyContent: 'center' },
  detailTitle: { color: '#FFFFFF', fontFamily: serif, fontSize: 30, fontWeight: '700', textAlign: 'center' },
  detailSub: { color: 'rgba(255,255,255,0.55)', textAlign: 'center', marginBottom: 18, marginTop: 4 },
  detailImg: { width: '100%', height: '58%', borderRadius: 26 },
  detailRow: { flexDirection: 'row', gap: 12, marginTop: 22 },
  detailBtn: {
    flex: 1, backgroundColor: 'rgba(44,44,46,0.95)', borderRadius: 999,
    paddingVertical: 16, alignItems: 'center',
  },
  deleteBtn: { backgroundColor: '#D92B2B' },
  detailBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
