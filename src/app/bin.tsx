import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassButton, Icon } from '@/components/ui/Chrome';
import { LockGate } from '@/components/ui/LockGate';
import { countLabel } from '@/engine/albums';
import { useStage } from '@/hooks/useStage';
import { clearList, daysLeft, deleteForGood, HAS_BIN, refreshBin, restore, useBin, type BinItem } from '@/lib/bin';
import { durationLabel } from '@/lib/similar';
import { useTheme } from '@/theme/themes';

const onIOS = Platform.OS === 'ios';
const GAP = 3;
const TILE = 110;
const BLUE = '#0A84FF';

function Tile({ item, side, picked, onPress }: { item: BinItem; side: number; picked: boolean; onPress?: () => void }) {
  const [failed, setFailed] = useState(false);
  const days = daysLeft(item);
  const left = `${days} ${days === 1 ? 'day' : 'days'}`;
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'checkbox' : 'image'}
      accessibilityState={onPress ? { checked: picked } : undefined}
      accessibilityLabel={`Deleted ${item.video ? 'video' : 'photo'}, ${left} left`}
      onPress={onPress}
      style={[styles.tile, { width: side, height: side }]}>
      {item.picture && !failed ? (
        <Image source={{ uri: item.picture }} recyclingKey={item.id} contentFit="cover" cachePolicy="memory" onError={() => setFailed(true)} style={StyleSheet.absoluteFill} />
      ) : <View style={[StyleSheet.absoluteFill, styles.blank]}><Icon name={item.video ? 'play' : 'photos'} size={26} color="#8E8E93" /></View>}
      <View pointerEvents="none" style={styles.fade} />
      <Text allowFontScaling={false} style={styles.days}>{left}</Text>
      {item.video ? <Text allowFontScaling={false} style={styles.time}>{durationLabel(item.durationSec)}</Text> : null}
      {onPress ? (
        <View style={[styles.mark, picked && styles.marked]}>{picked ? <Icon name="check" size={13} color="#FFFFFF" /> : null}</View>
      ) : null}
    </Pressable>
  );
}

function Contents({ safe }: { safe: boolean }) {
  const stage = useStage();
  const { box, edge } = stage;
  const c = useTheme();
  const { status, items } = useBin();
  const [picks, setPicks] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => { refreshBin(); }, []);

  const picked = items.filter((i) => picks.has(i.id)).map((i) => i.id);
  const everything = picked.length === items.length;
  const toggle = (id: string) => setPicks((now) => {
    const next = new Set(now);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  const run = async (work: (ids: string[]) => Promise<boolean>) => {
    setBusy(true);
    try {
      if (await work(picked)) setPicks(new Set());
    } catch {
      Alert.alert('That did not work', 'Your photos are still in the bin. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const openPhotos = () => {
    Alert.alert(
      'Recover in Photos',
      'In Photos, open Collections, then Recently Deleted under Utilities. Select what you want back, tap the three dots and choose Recover. It then returns to Flipsy by itself.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Photos',
          onPress: () => {
            Linking.openURL('photos-redirect://').catch(() => Alert.alert('Photos could not be opened', 'Please open the Photos app yourself.'));
          },
        },
      ],
    );
  };
  const clear = () => Alert.alert(
    'Clear this list?',
    'Flipsy forgets these pictures. The photos stay in Recently Deleted until their time is up.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: clearList }],
  );

  const columns = Math.max(3, Math.floor((box.w + GAP) / (TILE + GAP)));
  const side = (box.w - GAP * (columns - 1)) / columns;
  const about = onIOS
    ? 'Photos you deleted with Flipsy. They stay in Recently Deleted for 30 days, and only Apple’s Photos app can put them back.'
    : 'Photos and videos in your phone’s bin. After 30 days they are gone for good.';

  return (
    <View style={{ flex: 1, paddingLeft: box.x }}>
      <FlatList
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(i) => i.id}
        extraData={picks}
        renderItem={({ item }) => (
          <Tile item={item} side={side} picked={picks.has(item.id)} onPress={onIOS || busy ? undefined : () => toggle(item.id)} />
        )}
        columnWrapperStyle={{ gap: GAP, marginBottom: GAP }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ width: box.w, paddingTop: edge.top + 62, paddingBottom: edge.bottom + 90 }}
        ListHeaderComponent={(
          <View style={styles.head}>
            <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>Bin</Text>
            {items.length ? <Text style={[styles.about, { color: c.muted }]}>{countLabel(items.length)}. {about}</Text> : null}
            {safe ? null : (
              <Text style={[styles.about, { color: c.danger }]}>
                Your phone has no screen lock, so anyone holding it can open this. Set one up in your phone’s settings.
              </Text>
            )}
          </View>
        )}
        ListEmptyComponent={(
          <View style={styles.empty}>
            {status === 'loading' ? <ActivityIndicator color={c.text} /> : (
              <>
                <Icon name="trash" size={40} color={c.muted} />
                <Text style={[styles.emptyText, { color: c.muted }]}>
                  {status === 'error' ? 'The bin could not be read.'
                    : HAS_BIN ? 'Nothing here. What you delete stays recoverable for 30 days.'
                    : 'This version of Android has no bin. What you delete is gone for good.'}
                </Text>
                {status === 'error' ? (
                  <GlassButton label="Try again" onPress={refreshBin} style={styles.wide}><Text style={[styles.button, { color: c.text }]}>Try again</Text></GlassButton>
                ) : null}
              </>
            )}
          </View>
        )}
      />
      {items.length ? (
        <View pointerEvents="box-none" style={[styles.foot, { left: edge.left, right: edge.right, bottom: edge.bottom }]}>
          {onIOS ? (
            <>
              <GlassButton label="Recover in Photos" onPress={openPhotos} style={styles.wide}>
                <Icon name="undo" size={17} /><Text style={[styles.button, { color: c.text }]}>Recover in Photos</Text>
              </GlassButton>
              <GlassButton label="Clear list" onPress={clear} style={styles.wide}><Text style={[styles.button, { color: c.muted }]}>Clear list</Text></GlassButton>
            </>
          ) : picked.length ? (
            <>
              <GlassButton label={`Recover ${picked.length}`} disabled={busy} onPress={() => run(restore)} style={styles.wide}>
                <Icon name="undo" size={17} /><Text style={[styles.button, { color: c.text }]}>Recover {picked.length}</Text>
              </GlassButton>
              <GlassButton label={`Delete ${picked.length} for good`} disabled={busy} onPress={() => run(deleteForGood)} style={styles.wide}>
                <Text style={[styles.button, { color: c.danger }]}>Delete for good</Text>
              </GlassButton>
            </>
          ) : null}
        </View>
      ) : null}
      {!onIOS && items.length ? (
        <View style={{ position: 'absolute', top: edge.top, right: edge.right }}>
          <GlassButton
            label={everything ? 'Select none' : 'Select all'} disabled={busy} style={styles.wide}
            onPress={() => setPicks(new Set(everything ? [] : items.map((i) => i.id)))}>
            <Text style={[styles.button, { color: c.text }]}>{everything ? 'Select none' : 'Select all'}</Text>
          </GlassButton>
        </View>
      ) : null}
    </View>
  );
}

/** Deleted photos and videos, behind Face ID, a fingerprint or the phone's passcode. */
export default function Bin() {
  const { edge } = useStage();
  const c = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <LockGate reason="Unlock your deleted photos" title="The bin is locked" note="Only you can see what you deleted.">
        {(safe) => <Contents safe={safe} />}
      </LockGate>
      <View style={{ position: 'absolute', left: edge.left, top: edge.top }}>
        <GlassButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}><Icon name="back" /></GlassButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  head: { paddingHorizontal: 22, paddingBottom: 18, gap: 8 },
  title: { fontWeight: '700', fontSize: 32 },
  about: { fontSize: 14, lineHeight: 20, maxWidth: 560 },
  empty: { alignItems: 'center', gap: 16, paddingTop: 120, paddingHorizontal: 40 },
  emptyText: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  tile: { overflow: 'hidden', backgroundColor: 'rgba(128,128,128,0.2)' },
  blank: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#2C2C2E' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.6) 100%)' },
  days: { position: 'absolute', left: 7, bottom: 5, color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  time: { position: 'absolute', right: 7, bottom: 5, color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  mark: {
    position: 'absolute', right: 7, top: 7, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center',
  },
  marked: { backgroundColor: BLUE },
  foot: { position: 'absolute', flexDirection: 'row', justifyContent: 'center', gap: 12 },
  wide: { paddingHorizontal: 20 },
  button: { fontSize: 16, fontWeight: '600' },
});
