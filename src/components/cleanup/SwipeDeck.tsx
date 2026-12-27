import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn, interpolate, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AssetImage } from '@/components/ui/AssetImage';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { MONTH_NAMES, formatBytes, type PhotoAsset } from '@/lib/media';
import { display } from '@/theme/palette';
import { useTheme } from '@/theme/themes';
import { bestOf, durationLabel, extensionOf, type PhotoGroup } from '@/lib/similar';
import type { Stage } from '@/hooks/useStage';

const KEEP = '#30D96B';
const DELETE = '#FF453A';
type Verdict = 'keep' | 'delete';

/**
 * The photo pile, measured from Aceternity's "Empty State With Pictures": a straight framed
 * photo in front, one leaning right behind it and one leaning left at the back. Offsets are
 * for a CARD_W wide card and scale with it. The fourth place is where a new photo waits, unseen.
 */
const CARD_W = 288;
const CARD_H = 344;
const PLACE = [0, 1, 2, 3];
const PILE_X = [0, 40, -20, 0];
const PILE_Y = [0, -60, -40, 8];
const PILE_TILT = [0, 10, -5, 0];
/** The pile is dealt from the back, one photo every 200 ms. */
const DEAL = { stiffness: 190, damping: 32 };
const DEAL_STEP_MS = 200;

/** How far the right-leaning photo reaches, as fractions of the card width. */
const LEAN = (10 * Math.PI) / 180;
const RATIO = CARD_H / CARD_W;
const REACH_X = 40 / CARD_W + (Math.cos(LEAN) + RATIO * Math.sin(LEAN)) / 2;
const REACH_UP = 60 / CARD_W + (Math.sin(LEAN) + RATIO * (Math.cos(LEAN) - 1)) / 2;
const INFO_H = 74;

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

/** Starting a player can hold the app up, so wait for the card to land; videos flicked past never start one. */
function AfterLanding({ children }: { children: ReactNode }) {
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLanded(true), 300);
    return () => clearTimeout(t);
  }, []);
  return landed ? children : null;
}

function kindOf(asset: PhotoAsset) {
  if (asset.isScreenshot) return 'Screenshot';
  if (asset.isScreenRecording) return 'Screen recording';
  if (asset.mediaType === 'video') return `Video ${durationLabel(asset.durationSec)}`;
  return asset.isLive ? 'Live Photo' : null;
}

function CardFace({ asset, active, unit }: { asset: PhotoAsset; active: boolean; unit: number }) {
  // Fill the frame like a print, unless that would hide a real part of the photo.
  const shape = asset.width && asset.height ? asset.height / asset.width / RATIO : 0;
  const fills = asset.mediaType !== 'video' && shape > 0.86 && shape < 1.16;
  return (
    <View style={[styles.photo, { margin: 8 * unit - 1, borderRadius: 8 * unit }]}>
      {fills ? null : <AssetImage asset={asset} blurRadius={40} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} />}
      <AssetImage asset={asset} contentFit={fills ? 'cover' : 'contain'} labelSize={22} />
      {asset.mediaType === 'video' && active ? (
        <AfterLanding key={asset.id}><CardVideo asset={asset} /></AfterLanding>
      ) : null}
    </View>
  );
}

function DeckCard({ depth, slot, front, unit, dealDelay, exit, pull, command, onVerdict, children }: {
  /** 0 is the card on top. */
  depth: number;
  /** Fixed place in the month's order. */
  slot: number;
  /** Slot now in front. Swiping moves it on by one, which carries the whole pile forward. */
  front: SharedValue<number>;
  /** Card size relative to the original design. */
  unit: number;
  dealDelay: number;
  exit: number;
  /** -1..1 swipe progress of the top card, for the buttons. */
  pull: SharedValue<number>;
  /** Set to -1 or 1 by the buttons to throw the top card. */
  command: SharedValue<number>;
  onVerdict: (v: Verdict) => void;
  children: ReactNode;
}) {
  const width = CARD_W * unit;
  const height = CARD_H * unit;
  const c = useTheme();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grip = useSharedValue(1);
  const leaving = useSharedValue(false);
  // Photos joining at the back are simply uncovered; the first ones, and one brought back by undo, are dealt.
  const deal = useSharedValue(depth > 2 ? 1 : 0);
  const [dealtInFront] = useState(depth === 0);
  const threshold = Math.min(130, width * 0.3);
  const top = depth === 0;

  useEffect(() => {
    if (deal.get() < 1) deal.set(withDelay(dealDelay, withSpring(1, DEAL)));
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const settle = (v: Verdict) => onVerdict(v);
  const buzz = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); };
  const leave = (dir: number, duration: number) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    x.set(withTiming(dir * exit, { duration }, (done) => {
      if (!done) return;
      pull.set(withTiming(0, { duration: 160 }));
      scheduleOnRN(settle, dir > 0 ? 'delete' : 'keep');
    }));
  };

  useAnimatedReaction(
    () => (top ? Math.max(-1, Math.min(1, x.get() / threshold)) : 0),
    (value, previous) => {
      if (!top || previous === null || value === previous) return;
      pull.set(value);
      front.set(slot + Math.abs(value));
    },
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
    const place = Math.max(0, Math.min(3, slot - front.get()));
    const dealt = deal.get();
    const fromY = dealtInFront ? 60 : 8;
    const fromTilt = dealtInFront ? 10 : 0;
    const tilt = fromTilt + (interpolate(place, PLACE, PILE_TILT) - fromTilt) * dealt;
    return {
      opacity: Math.min(1, dealt) * Math.min(1, 3 - place),
      transform: [
        { translateX: x.get() + interpolate(place, PLACE, PILE_X) * dealt * unit },
        { translateY: y.get() + (fromY + (interpolate(place, PLACE, PILE_Y) - fromY) * dealt) * unit },
        { rotateZ: `${tilt + (x.get() / width) * 13 * grip.get()}deg` },
      ],
    };
  });
  const keepStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -x.get() / threshold)) }));
  const deleteStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, x.get() / threshold)) }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, { backgroundColor: c.print, borderColor: c.hairline, width, height, borderRadius: 16 * unit, zIndex: 10 - depth }, cardStyle]}>
        {children}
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

/** A pile of framed photos: swipe the front one left to keep it, right to delete it. */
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
  const c = useTheme();
  const pull = useSharedValue(0);
  const command = useSharedValue(0);

  const queue = groups.flatMap((g) => g.assets);
  const current = groups[0];
  const similar = current && current.assets.length > 1 ? current : undefined;
  const best = similar ? bestOf(similar.assets, picks[similar.key]) : undefined;
  const decided = total - queue.length;

  const front = useSharedValue(decided);
  const [firstDeal, setFirstDeal] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setFirstDeal(false), DEAL_STEP_MS * 3);
    return () => clearTimeout(t);
  }, []);
  // A swipe has already moved the pile on; undo and "keep best" have not.
  useEffect(() => {
    if (Math.abs(front.get() - decided) > 0.01) front.set(withSpring(decided, DEAL));
  }, [decided, front]);

  // Wide windows (an open iPhone Duo, tablets) put the buttons beside the card.
  const wide = box.w > box.h * 1.05;
  const headH = edge.top - box.y + 74;
  const chipH = 52;
  const footH = edge.bottom - stage.insets.bottom + (wide ? 0 : 74 + 18);
  const room = box.h - headH - chipH - footH - INFO_H - 12;
  // Side buttons sit clear of the leaning photo, equally far on both sides.
  const widest = wide ? (box.w / 2 - 130) / (2 * REACH_X - 0.5) : (box.w / 2 - 4) / REACH_X;
  const width = Math.max(150, Math.min(widest, room / (RATIO + REACH_UP), CARD_W * 1.7));
  const unit = width / CARD_W;
  const height = width * RATIO;
  const side = { width: 130 + (2 * REACH_X - 1) * width, alignItems: 'center' } as const;
  const shown = queue[0];

  const keep = (
    <RoundButton icon="check" color={KEEP} label="Keep" glow={pull} disabled={!queue.length} onPress={() => command.set(-1)} />
  );
  const remove = (
    <RoundButton icon="trash" color={DELETE} label="Delete" glow={pull} disabled={!queue.length} onPress={() => command.set(1)} />
  );
  const undo = <RoundButton icon="undo" color={c.text} label="Undo" big={false} disabled={!canUndo} onPress={onUndo} />;

  return (
    <View style={[StyleSheet.absoluteFill, { paddingLeft: box.x, paddingRight: stage.insets.right, paddingTop: box.y }]}>
      <View pointerEvents="none" style={[styles.progress, { backgroundColor: c.faint, top: edge.top + 62, left: edge.left, right: edge.right }]}>
        <View style={[styles.bar, { backgroundColor: c.text, width: `${total ? (decided / total) * 100 : 0}%` }]} />
      </View>

      <View style={[styles.similar, { marginTop: headH, height: chipH }]}>
        {similar && best ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onVerdict('delete', similar.assets.filter((a) => a.id !== best.id).map((a) => a.id));
            }}
            style={({ pressed }) => [styles.similarPill, { backgroundColor: c.faint }, pressed && { opacity: 0.7 }]}>
            {similar.assets.slice(0, 4).map((a, i) => (
              <View key={a.id} style={[styles.thumb, { borderColor: c.panel }, i > 0 && { marginLeft: -13 }, a.id === best.id && styles.bestThumb]}>
                <AssetImage asset={a} labelSize={6} />
              </View>
            ))}
            <Text style={[styles.similarText, { color: c.text }]}>
              {similar.assets.length} similar · Keep best, delete {similar.assets.length - 1}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.row, { height, marginTop: REACH_UP * width + Math.max(0, room - (RATIO + REACH_UP) * width) / 2 }]}>
        {wide ? <View style={side}>{keep}</View> : null}
        <View style={{ width, height }}>
          {/* Three show; two more load out of sight so they are ready when uncovered. */}
          {queue.slice(0, 5).map((asset, depth) => (
            <DeckCard
              key={asset.id}
              depth={depth}
              slot={decided + depth}
              front={front}
              unit={unit}
              dealDelay={firstDeal ? (2 - depth) * DEAL_STEP_MS : 0}
              exit={stage.width / 2 + width}
              pull={pull}
              command={command}
              onVerdict={(v) => onVerdict(v, [asset.id])}>
              <CardFace asset={asset} active={depth === 0} unit={unit} />
            </DeckCard>
          ))}
        </View>
        {wide ? <View style={side}>{remove}<View style={styles.sideUndo}>{undo}</View></View> : null}
      </View>

      {shown ? (
        <Animated.View key={shown.id} entering={FadeIn.duration(180)} pointerEvents="none" style={styles.info}>
          <View style={styles.title}>
            <Text allowFontScaling={false} style={[styles.day, { color: c.text }]}>{MONTH_NAMES[shown.month - 1]} {shown.day}</Text>
            {shown.isFavorite ? <Icon name="star" size={17} color="#FFD60A" /> : null}
          </View>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { color: c.muted }]}>
            {[kindOf(shown), extensionOf(shown), `about ${formatBytes(shown.estBytes)}`].filter(Boolean).join('  ·  ')}
          </Text>
        </Animated.View>
      ) : null}

      {wide ? null : (
        <View style={[styles.buttons, { left: box.x, width: box.w, bottom: edge.bottom }]}>
          {keep}{undo}{remove}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { position: 'absolute', height: 3, borderRadius: 2, overflow: 'hidden' },
  bar: { height: 3, borderRadius: 2 },
  similar: { alignItems: 'center', justifyContent: 'center' },
  similarPill: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingLeft: 6, paddingRight: 14,
    borderRadius: 22,
  },
  thumb: { width: 30, height: 30, borderRadius: 9, overflow: 'hidden', borderWidth: 1.5 },
  bestThumb: { borderColor: '#FFD60A', zIndex: 2 },
  similarText: { fontSize: 13, fontWeight: '600', marginLeft: 9 },
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  // Hangs below, so Delete stays level with Keep.
  sideUndo: { position: 'absolute', top: 86 },
  card: {
    position: 'absolute', left: 0, top: 0, borderWidth: 1,
    boxShadow: '0px 1px 3px rgba(0,0,0,0.1), 0px 1px 2px rgba(0,0,0,0.1)',
  },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: '#1C1C1E' },
  info: { height: INFO_H, alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingHorizontal: 20 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  day: { fontFamily: display, fontSize: 26, includeFontPadding: false },
  meta: { fontSize: 14, fontWeight: '500' },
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
