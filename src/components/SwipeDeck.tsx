import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AssetImage } from '@/components/AssetImage';
import { GlassButton, Icon } from '@/components/Chrome';
import { MONTH_NAMES, formatBytes, type PhotoAsset } from '@/lib/media';
import { display } from '@/lib/palette';
import { bestOf, durationLabel, extensionOf, type PhotoGroup } from '@/lib/similar';
import type { Stage } from '@/lib/stage';

const KEEP = '#30D96B';
const DELETE = '#FF453A';
const RADIUS = 28;
type Verdict = 'keep' | 'delete';

/** Muted, looping playback for the card on top. Tap the speaker for sound. */
function CardVideo({ asset }: { asset: PhotoAsset }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [muted, setMuted] = useState(true);
  const player = useVideoPlayer(null, (p) => { p.loop = true; p.muted = true; });
  useEffect(() => {
    let live = true;
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') setState('ready');
      if (status === 'error') setState('failed');
    });
    // Gallery videos must load asynchronously: iOS resolves ph:// addresses first.
    player.replaceAsync({ uri: asset.id }).then(() => { if (live) player.play(); }, () => { if (live) setState('failed'); });
    return () => { live = false; sub.remove(); };
  }, [asset.id, player]);

  return (
    <>
      {state === 'failed' ? null : (
        <VideoView
          player={player}
          nativeControls={false}
          contentFit="contain"
          surfaceType="textureView"
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: state === 'ready' ? 1 : 0 }]}
        />
      )}
      {state === 'failed' ? (
        <View style={styles.unplayable}><Text style={styles.chipText}>Preview not supported on this phone</Text></View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={muted ? 'Turn sound on' : 'Turn sound off'}
          hitSlop={10}
          style={styles.sound}
          onPress={() => {
            // The player is a native object; its setters are the documented API.
            // eslint-disable-next-line react-hooks/immutability
            player.muted = !muted;
            setMuted(!muted);
          }}>
          <Icon name={muted ? 'muted' : 'sound'} size={18} />
        </Pressable>
      )}
    </>
  );
}

function CardFace({ asset, active }: { asset: PhotoAsset; active: boolean }) {
  const video = asset.mediaType === 'video';
  const kind = asset.isScreenshot
    ? 'Screenshot'
    : asset.isScreenRecording
      ? 'Screen recording'
      : video
        ? `Video ${durationLabel(asset.durationSec)}`
        : asset.isLive
          ? 'Live Photo'
          : null;
  return (
    <View style={styles.face}>
      {/* The whole photo is always visible; a blurred copy fills the rest of the card. */}
      <AssetImage asset={asset} blurRadius={40} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} />
      <AssetImage asset={asset} contentFit="contain" labelSize={22} />
      {video && active ? <CardVideo key={asset.id} asset={asset} /> : null}
      <View pointerEvents="none" style={styles.scrim} />
      <View pointerEvents="none" style={[styles.info, video && { right: 64 }]}>
        <Text allowFontScaling={false} style={styles.day}>
          {MONTH_NAMES[asset.month - 1]} {asset.day}
        </Text>
        <View style={styles.chips}>
          {asset.isFavorite ? <View style={styles.chip}><Icon name="star" size={13} color="#FFD60A" /></View> : null}
          {kind ? <View style={styles.chip}><Text style={styles.chipText}>{kind}</Text></View> : null}
          <View style={styles.chip}><Text style={styles.chipText}>{extensionOf(asset)}</Text></View>
          <View style={styles.chip}><Text style={styles.chipText}>about {formatBytes(asset.estBytes)}</Text></View>
        </View>
      </View>
    </View>
  );
}

function DeckCard({ depth, width, height, exit, pull, command, onVerdict, children }: {
  /** 0 is the card on top. */
  depth: number; width: number; height: number; exit: number;
  /** -1..1 swipe progress of the top card, shared with the cards behind it. */
  pull: SharedValue<number>;
  /** Set to -1 or 1 by the buttons to throw the top card. */
  command: SharedValue<number>;
  onVerdict: (v: Verdict) => void;
  children: ReactNode;
}) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grip = useSharedValue(1);
  const leaving = useSharedValue(false);
  const threshold = Math.min(130, width * 0.3);
  const top = depth === 0;

  // `pull` stays at full until the next card is on top and resets it, so nothing jumps back.
  useLayoutEffect(() => { if (top) pull.set(0); }, [top, pull]);
  const settle = (v: Verdict) => onVerdict(v);
  const buzz = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); };
  const leave = (dir: number, duration: number) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    x.set(withTiming(dir * exit, { duration }, (done) => {
      if (done) scheduleOnRN(settle, dir > 0 ? 'delete' : 'keep');
    }));
  };

  useAnimatedReaction(
    () => (top ? Math.max(-1, Math.min(1, x.get() / threshold)) : 0),
    (value, previous) => { if (top && value !== previous) pull.set(value); },
  );
  useAnimatedReaction(
    () => (top ? command.get() : 0),
    (dir) => {
      if (dir === 0) return;
      command.set(0);
      leave(dir, 280);
    },
  );

  const armed = useSharedValue(false);
  const pan = Gesture.Pan()
    .enabled(top)
    .onStart((e) => { grip.set(e.y < height / 2 ? 1 : -1); })
    .onUpdate((e) => {
      if (leaving.get()) return;
      x.set(e.translationX);
      y.set(e.translationY * 0.55);
      const over = Math.abs(e.translationX) > threshold;
      if (over !== armed.get()) {
        armed.set(over);
        if (over) scheduleOnRN(buzz);
      }
    })
    .onEnd((e) => {
      armed.set(false);
      const flick = Math.abs(e.velocityX) > 750 && Math.sign(e.velocityX) === Math.sign(e.translationX);
      if (Math.abs(e.translationX) > threshold || (flick && Math.abs(e.translationX) > 18)) {
        leave(Math.sign(e.translationX), 220);
      } else if (!leaving.get()) {
        x.set(withSpring(0, { damping: 18, stiffness: 210, velocity: e.velocityX }));
        y.set(withSpring(0, { damping: 18, stiffness: 210, velocity: e.velocityY * 0.55 }));
      }
    });

  const cardStyle = useAnimatedStyle(() => {
    const back = top ? 0 : Math.max(0, depth - Math.abs(pull.get()));
    return {
      opacity: back > 2 ? 0 : 1,
      transform: [
        { translateX: x.get() },
        { translateY: y.get() + back * 15 },
        { rotateZ: `${(x.get() / width) * 13 * grip.get()}deg` },
        { scale: 1 - back * 0.055 },
      ],
    };
  });
  const dimStyle = useAnimatedStyle(() => ({
    opacity: top ? 0 : Math.max(0, depth - Math.abs(pull.get())) * 0.28,
  }));
  const keepStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -x.get() / threshold)) }));
  const deleteStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, x.get() / threshold)) }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, { width, height, zIndex: 10 - depth }, cardStyle]}>
        <Animated.View entering={FadeIn.duration(160)} style={StyleSheet.absoluteFill}>{children}</Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dimStyle]} />
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.keepStamp, keepStyle]}>
          <Text allowFontScaling={false} style={[styles.stampText, { color: KEEP }]}>KEEP</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.deleteStamp, deleteStyle]}>
          <Text allowFontScaling={false} style={[styles.stampText, { color: DELETE }]}>DELETE</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

function RoundButton({ icon, color, label, onPress, glow, big = true, disabled }: {
  icon: 'check' | 'trash' | 'undo'; color: string; label: string; onPress: () => void;
  glow?: SharedValue<number>; big?: boolean; disabled?: boolean;
}) {
  const dir = icon === 'trash' ? 1 : -1;
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (glow ? Math.max(0, glow.get() * dir) * 0.16 : 0) }],
  }));
  const size = big ? 68 : 50;
  return (
    <Animated.View style={style}>
      <GlassButton
        label={label}
        disabled={disabled}
        onPress={onPress}
        style={{ width: size, height: size, borderRadius: size / 2, opacity: disabled ? 0.35 : 1 }}>
        <Icon name={icon} size={big ? 28 : 20} color={color} />
      </GlassButton>
    </Animated.View>
  );
}

/** One big card at a time: swipe left to keep, right to delete. */
export function SwipeDeck({ stage, groups, total, picks, canUndo, onVerdict, onUndo }: {
  stage: Stage;
  /** What is still undecided, in order. */
  groups: PhotoGroup[];
  total: number;
  picks: Record<string, string>;
  canUndo: boolean;
  onVerdict: (verdict: Verdict, ids: string[]) => void;
  onUndo: () => void;
}) {
  const { box, edge } = stage;
  const pull = useSharedValue(0);
  const command = useSharedValue(0);

  const queue = groups.flatMap((g) => g.assets);
  const current = groups[0];
  const similar = current && current.assets.length > 1 ? current : undefined;
  const best = similar ? bestOf(similar.assets, picks[similar.key]) : undefined;
  const decided = total - queue.length;

  // Wide windows (an open iPhone Duo, tablets) put the buttons beside the card.
  const wide = box.w > box.h * 1.05;
  const headH = edge.top - box.y + 74;
  const chipH = 52;
  const footH = edge.bottom - stage.insets.bottom + (wide ? 0 : 74 + 18);
  const height = Math.max(220, box.h - headH - chipH - footH - 12);
  const width = Math.min(box.w - (wide ? 260 : 32), height * 0.82, 620);

  const keep = (
    <RoundButton icon="check" color={KEEP} label="Keep" glow={pull} disabled={!queue.length} onPress={() => command.set(-1)} />
  );
  const remove = (
    <RoundButton icon="trash" color={DELETE} label="Delete" glow={pull} disabled={!queue.length} onPress={() => command.set(1)} />
  );
  const undo = <RoundButton icon="undo" color="#FFFFFF" label="Undo" big={false} disabled={!canUndo} onPress={onUndo} />;

  return (
    <View style={[StyleSheet.absoluteFill, { paddingLeft: box.x, paddingRight: stage.insets.right, paddingTop: box.y }]}>
      <View pointerEvents="none" style={[styles.progress, { top: edge.top + 62, left: edge.left, right: edge.right }]}>
        <View style={[styles.bar, { width: `${total ? (decided / total) * 100 : 0}%` }]} />
      </View>

      <View style={[styles.similar, { marginTop: headH, height: chipH }]}>
        {similar && best ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onVerdict('delete', similar.assets.filter((a) => a.id !== best.id).map((a) => a.id));
            }}
            style={({ pressed }) => [styles.similarPill, pressed && { opacity: 0.7 }]}>
            {similar.assets.slice(0, 4).map((a, i) => (
              <View key={a.id} style={[styles.thumb, i > 0 && { marginLeft: -13 }, a.id === best.id && styles.bestThumb]}>
                <AssetImage asset={a} labelSize={6} />
              </View>
            ))}
            <Text style={styles.similarText}>
              {similar.assets.length} similar · Keep best, delete {similar.assets.length - 1}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.row, { height }]}>
        {wide ? <View style={styles.side}>{keep}</View> : null}
        <View style={{ width, height }}>
          {queue.slice(0, 3).map((asset, depth) => (
            <DeckCard
              key={asset.id}
              depth={depth}
              width={width}
              height={height}
              exit={stage.width / 2 + width}
              pull={pull}
              command={command}
              onVerdict={(v) => onVerdict(v, [asset.id])}>
              <CardFace asset={asset} active={depth === 0} />
            </DeckCard>
          ))}
        </View>
        {wide ? <View style={styles.side}>{remove}<View style={styles.sideUndo}>{undo}</View></View> : null}
      </View>

      {wide ? null : (
        <View style={[styles.buttons, { left: box.x, width: box.w, bottom: edge.bottom }]}>
          {keep}{undo}{remove}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  bar: { height: 3, borderRadius: 2, backgroundColor: '#FFFFFF' },
  similar: { alignItems: 'center', justifyContent: 'center' },
  similarPill: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingLeft: 6, paddingRight: 14,
    borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.13)',
  },
  thumb: { width: 30, height: 30, borderRadius: 9, overflow: 'hidden', borderWidth: 1.5, borderColor: '#262628' },
  bestThumb: { borderColor: '#FFD60A', zIndex: 2 },
  similarText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', marginLeft: 9 },
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  side: { width: 130, alignItems: 'center' },
  // Hangs below, so Delete stays level with Keep.
  sideUndo: { position: 'absolute', top: 86 },
  card: {
    position: 'absolute', left: 0, top: 0, borderRadius: RADIUS, backgroundColor: '#1C1C1E',
    boxShadow: '0px 12px 28px rgba(0,0,0,0.5)',
  },
  face: { ...StyleSheet.absoluteFill, borderRadius: RADIUS, overflow: 'hidden', backgroundColor: '#1C1C1E' },
  dim: { backgroundColor: '#000000', borderRadius: RADIUS },
  scrim: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: 150,
    backgroundImage: 'linear-gradient(0deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0) 100%)',
  },
  info: { position: 'absolute', left: 20, right: 20, bottom: 18, gap: 9 },
  day: { color: '#FFFFFF', fontFamily: display, fontSize: 29, includeFontPadding: false },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    height: 25, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: 'rgba(60,60,64,0.75)',
  },
  chipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  unplayable: {
    position: 'absolute', top: 18, alignSelf: 'center', height: 28, borderRadius: 14, paddingHorizontal: 12,
    justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sound: {
    position: 'absolute', right: 16, bottom: 20, zIndex: 3, width: 38, height: 38, borderRadius: 19,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(60,60,64,0.75)',
  },
  stamp: { position: 'absolute', top: 30, borderWidth: 4, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 3, backgroundColor: 'rgba(0,0,0,0.25)' },
  keepStamp: { right: 24, borderColor: KEEP, transform: [{ rotateZ: '13deg' }] },
  deleteStamp: { left: 24, borderColor: DELETE, transform: [{ rotateZ: '-13deg' }] },
  stampText: { fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  buttons: { position: 'absolute', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 26, height: 74 },
});
