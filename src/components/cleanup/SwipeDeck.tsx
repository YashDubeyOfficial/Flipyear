import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing, FadeIn, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AssetImage } from '@/components/ui/AssetImage';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { MONTH_NAMES, formatBytes, type PhotoAsset } from '@/lib/media';
import { useAppCovered } from '@/lib/lock';
import { useTheme } from '@/theme/themes';
import { bestOf, durationLabel, extensionOf, type PhotoGroup } from '@/lib/similar';
import type { Stage } from '@/hooks/useStage';

const KEEP = '#30D96B';
const DELETE = '#FF453A';
type Verdict = 'keep' | 'delete';

/**
 * The cards behind lie shuffled: one leans right, the next left, and so on. A card keeps its lean
 * until it comes to the front, so nothing behind moves while the front card is dragged.
 */
const LEANS = [{ x: 0.035, y: -0.035, tilt: 7 }, { x: -0.03, y: -0.02, tilt: -5 }];
/** Room above the front card for the corners of the leaning ones. */
const CORNERS = 30;
/** Cards in view. One more waits behind them, already loaded. */
const SHOWN = 3;
/** The next card stepping forward once the front one has left. */
const STEP = { duration: 260, easing: Easing.out(Easing.cubic) };
/** The stack is dealt from the back when the month opens. */
const DEAL = { stiffness: 190, damping: 32 };
const DEAL_STEP_MS = 120;
const INFO_H = 95;
const BUTTON_H = 92;
/** Height of a similar shot under the card, as a part of the screen, and its limits. */
const SHOT = { share: 0.17, least: 88, most: 170 };
/** Title and margins around the similar shots. */
const SHOTS_EXTRA = 50;

type Size = { w: number; h: number };

/**
 * Cards are always large: between upright 3:4 and square. Taller and wider photos fill the card and
 * are cut at the edges, and a tap shows them whole.
 */
function cardSize(a: PhotoAsset, room: Size): Size {
  const ratio = Math.max(0.75, Math.min(1, a.width && a.height ? a.width / a.height : 0.75));
  return ratio > room.w / room.h ? { w: room.w, h: room.w / ratio } : { w: room.h * ratio, h: room.h };
}

/** Muted, looping playback for the card on top. Tap the speaker for sound. */
function CardVideo({ asset, whole = false }: { asset: PhotoAsset; whole?: boolean }) {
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
          contentFit={whole ? 'contain' : 'cover'}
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

function CardFace({ asset, active }: { asset: PhotoAsset; active: boolean }) {
  return (
    <>
      {/* Without a recycling key the last photo stays up until another pick has loaded. */}
      <AssetImage asset={asset} recyclingKey={null} transition={140} labelSize={22} />
      {asset.mediaType === 'video' && active ? (
        <AfterLanding key={asset.id}><CardVideo asset={asset} /></AfterLanding>
      ) : null}
    </>
  );
}

function DeckCard({ depth, lean, size, middle, area, dealDelay, exit, pull, command, stamps, video, onVerdict, onTap, children }: {
  /** 0 is the card in front. The others lie still behind it until it has left. */
  depth: number;
  lean: (typeof LEANS)[number];
  size: Size;
  /** Height of the card's centre in the room. Similar shots below push it up. */
  middle: number;
  /** Room the stack lies in. */
  area: Size;
  dealDelay: number;
  exit: number;
  /** -1..1 swipe progress of the front card, for the buttons. */
  pull: SharedValue<number>;
  /** Set to -1 or 1 by the buttons to throw the front card. */
  command: SharedValue<number>;
  /** Words on the card while it is dragged. */
  stamps: { keep: string; remove: string; note?: string };
  /** Its lower right corner holds the sound button. */
  video: boolean;
  onVerdict: (v: Verdict) => void;
  onTap: () => void;
  children: ReactNode;
}) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grip = useSharedValue(1);
  const leaving = useSharedValue(false);
  const place = useSharedValue(depth);
  const w = useSharedValue(size.w);
  const h = useSharedValue(size.h);
  const centre = useSharedValue(middle);
  // Cards joining at the back are simply uncovered; the first ones, and one brought back by undo, are dealt.
  const deal = useSharedValue(depth >= SHOWN ? 1 : 0);
  const threshold = Math.min(130, area.w * 0.3);
  const top = depth === 0;

  useEffect(() => {
    if (deal.get() < 1) deal.set(withDelay(dealDelay, withSpring(1, DEAL)));
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    place.set(withTiming(depth, STEP));
    w.set(withTiming(size.w, STEP));
    h.set(withTiming(size.h, STEP));
    centre.set(withTiming(middle, STEP));
  }, [depth, size.w, size.h, middle, place, w, h, centre]);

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
    (value, previous) => { if (top && previous !== null && value !== previous) pull.set(value); },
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
    .onStart((e) => { grip.set(e.y < h.get() / 2 ? 1 : -1); })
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

  const tap = Gesture.Tap().enabled(top).maxDistance(8).onEnd((e) => {
    if (leaving.get() || (video && e.x > w.get() - 70 && e.y > h.get() - 74)) return;
    scheduleOnRN(onTap);
  });

  const cardStyle = useAnimatedStyle(() => {
    const back = place.get();
    const behind = Math.min(1, back);
    return {
      width: w.get(), height: h.get(),
      left: (area.w - w.get()) / 2, top: centre.get() - h.get() / 2,
      opacity: Math.min(1, deal.get()) * Math.max(0, Math.min(1, SHOWN - back)),
      transform: [
        { translateX: x.get() + lean.x * w.get() * behind },
        { translateY: y.get() + lean.y * w.get() * behind + 60 * (1 - deal.get()) },
        { rotateZ: `${(x.get() / area.w) * 13 * grip.get() + lean.tilt * behind}deg` },
      ],
    };
  });
  const shadeStyle = useAnimatedStyle(() => ({ opacity: Math.min(0.4, place.get() * 0.18) }));
  const keepStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -x.get() / threshold)) }));
  const deleteStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, x.get() / threshold)) }));

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View style={[styles.card, { zIndex: 10 - depth }, cardStyle]}>
        <View style={styles.photo}>
          {children}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.shade, shadeStyle]} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.edge]} />
        </View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.keepStamp, keepStyle]}>
          <Text allowFontScaling={false} style={[styles.stampText, { color: KEEP }]}>{stamps.keep}</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.deleteStamp, deleteStyle]}>
          <Text allowFontScaling={false} style={[styles.stampText, { color: DELETE }]}>{stamps.remove}</Text>
          {stamps.note ? <Text allowFontScaling={false} style={styles.stampNote}>{stamps.note}</Text> : null}
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

/** The shots of one moment under the card. The one to keep is ticked, the others go. */
function SimilarStrip({ assets, bestId, height, onPick }: {
  assets: PhotoAsset[]; bestId: string; height: number; onPick: (id: string) => void;
}) {
  const c = useTheme();
  // The suggested shot comes first, so it is in view. Tapping another one moves nothing.
  const first = bestOf(assets);
  const shots = [first, ...assets.filter((a) => a.id !== first.id)];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {shots.map((a, i) => {
        const best = a.id === bestId;
        return (
          <Pressable
            key={a.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: best }}
            accessibilityLabel={`Shot ${i + 1}, ${best ? 'stays' : 'will be deleted'}`}
            onPress={() => { Haptics.selectionAsync(); onPick(a.id); }}>
            <View style={[styles.thumb, { height, width: height * 0.75, borderColor: best ? KEEP : 'transparent' }]}>
              <View style={styles.shot}>
                <AssetImage asset={a} labelSize={12} />
                {best ? null : <View style={[StyleSheet.absoluteFill, styles.shade, { opacity: 0.28 }]} />}
              </View>
            </View>
            <View style={[styles.mark, { backgroundColor: best ? KEEP : DELETE, borderColor: c.bg }]}>
              <Icon name={best ? 'check' : 'trash'} size={14} color="#FFFFFF" />
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function RoundButton({ icon, color, label, onPress, glow, big = true, disabled }: {
  icon: 'check' | 'trash' | 'undo'; color: string;
  /** Also written under the button. */
  label: string; onPress: () => void;
  glow?: SharedValue<number>; big?: boolean; disabled?: boolean;
}) {
  const c = useTheme();
  const dir = icon === 'trash' ? 1 : -1;
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (glow ? Math.max(0, glow.get() * dir) * 0.16 : 0) }],
  }));
  const size = big ? 68 : 50;
  return (
    <View style={[styles.choice, disabled && { opacity: 0.35 }]}>
      <Animated.View style={style}><GlassButton
        label={label}
        disabled={disabled}
        onPress={onPress}
        style={{ width: size, height: size, borderRadius: size / 2 }}>
        <Icon name={icon} size={big ? 28 : 20} color={color} />
      </GlassButton></Animated.View>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.label, { color: c.muted }]}>{label}</Text>
    </View>
  );
}

/**
 * A stack of photos: swipe the front one left to keep it, right to delete it. Similar shots are one
 * card with one decision: pick the shot that stays, then swipe right to delete the others.
 */
export function SwipeDeck({ stage, groups, total, picks, canUndo, onVerdict, onPick, onUndo }: {
  stage: Stage;
  /** What is still undecided, in order. */
  groups: PhotoGroup[];
  total: number;
  picks: Record<string, string>;
  canUndo: boolean;
  /** `kept` are shots decided on in the same step, so they don't come up again. */
  onVerdict: (verdict: Verdict, ids: string[], kept?: string[]) => void;
  onPick: (group: string, id: string) => void;
  onUndo: () => void;
}) {
  const { box, edge } = stage;
  const c = useTheme();
  const pull = useSharedValue(0);
  const command = useSharedValue(0);

  const current = groups[0];
  const left = groups.reduce((n, g) => n + g.assets.length, 0);
  const decided = total - left;
  const [firstDeal, setFirstDeal] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setFirstDeal(false), DEAL_STEP_MS * SHOWN);
    return () => clearTimeout(t);
  }, []);

  // Wide windows (an open iPhone Duo, tablets) put the buttons beside the card.
  const wide = box.w > box.h * 1.05;
  const headH = edge.top - box.y + 74;
  const footH = edge.bottom - stage.insets.bottom + (wide ? 0 : BUTTON_H + 10);
  const room: Size = {
    w: Math.min(box.w - (wide ? 2 * 170 : 40), 620),
    h: Math.max(150, box.h - headH - CORNERS - footH - INFO_H - 4),
  };
  const shotH = Math.max(SHOT.least, Math.min(SHOT.most, box.h * SHOT.share));
  const covered = useAppCovered((s) => s.covered);
  const [whole, setWhole] = useState<PhotoAsset | null>(null);
  if (!current) return null;

  const shown = bestOf(current.assets, picks[current.key]);
  const spares = current.assets.length - 1;
  // Similar shots need more room than the date does, which their card gives up.
  const roomOf = (g: PhotoGroup): Size => ({ w: room.w, h: room.h - (g.assets.length > 1 ? shotH + SHOTS_EXTRA - INFO_H : 0) });
  const front = cardSize(shown, roomOf(current));
  const verdict = (g: PhotoGroup, v: Verdict) => {
    const best = bestOf(g.assets, picks[g.key]);
    const others = g.assets.filter((a) => a.id !== best.id).map((a) => a.id);
    if (v === 'keep') onVerdict('keep', g.assets.map((a) => a.id));
    else if (others.length) onVerdict('delete', others, [best.id]);
    else onVerdict('delete', [best.id]);
  };

  const keep = <RoundButton icon="check" color={KEEP} label={spares ? 'Keep all' : 'Keep'} glow={pull} onPress={() => command.set(-1)} />;
  const remove = <RoundButton icon="trash" color={DELETE} label={spares ? `Delete ${spares}` : 'Delete'} glow={pull} onPress={() => command.set(1)} />;
  const undo = <RoundButton icon="undo" color={c.text} label="Undo" big={false} disabled={!canUndo} onPress={onUndo} />;
  const day = `${MONTH_NAMES[shown.month - 1]} ${shown.day}`;

  return (
    <View style={[StyleSheet.absoluteFill, { paddingLeft: box.x, paddingRight: stage.insets.right, paddingTop: box.y }]}>
      <View pointerEvents="none" style={[styles.progress, { backgroundColor: c.faint, top: edge.top + 62, left: edge.left, right: edge.right }]}>
        <View style={[styles.bar, { backgroundColor: c.text, width: `${total ? (decided / total) * 100 : 0}%` }]} />
      </View>

      <View style={[styles.row, { height: room.h, marginTop: headH + CORNERS }]}>
        {wide ? <View style={styles.side}>{keep}</View> : null}
        <View style={{ width: room.w, height: room.h }}>
          {groups.slice(0, SHOWN + 1).map((g, depth) => {
            const best = bestOf(g.assets, picks[g.key]);
            const others = g.assets.length - 1;
            return (
              <DeckCard
                key={g.key}
                depth={depth}
                // Counted from the end, so a card keeps its lean as the stack shrinks.
                lean={LEANS[(groups.length - depth) % 2]}
                // Behind, every card takes the front one's shape, so the stack has clean edges.
                size={front}
                middle={roomOf(current).h / 2}
                area={room}
                dealDelay={firstDeal ? Math.max(0, SHOWN - 1 - depth) * DEAL_STEP_MS : 0}
                exit={stage.width / 2 + room.w}
                pull={pull}
                command={command}
                stamps={others ? { keep: 'KEEP ALL', remove: `DELETE ${others}`, note: 'This one stays' } : { keep: 'KEEP', remove: 'DELETE' }}
                video={best.mediaType === 'video'}
                onVerdict={(v) => verdict(g, v)}
                onTap={() => setWhole(best)}>
                <CardFace asset={best} active={depth === 0 && !whole} />
                {others && depth === 0 ? (
                  <View style={styles.stays}>
                    <Icon name="check" size={12} color={KEEP} />
                    <Text allowFontScaling={false} style={styles.chipText}>Stays</Text>
                  </View>
                ) : null}
              </DeckCard>
            );
          })}
        </View>
        {wide ? <View style={styles.side}>{remove}<View style={styles.sideUndo}>{undo}</View></View> : null}
      </View>

      {spares ? (
        <Animated.View key={current.key} entering={FadeIn.duration(180)} style={[styles.stripBox, { height: shotH + SHOTS_EXTRA, marginTop: INFO_H - shotH - SHOTS_EXTRA }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.pick, { color: c.text }]}>
            {spares + 1} similar shots<Text style={{ color: c.muted }}>  ·  Tap the one to keep</Text>
          </Text>
          <SimilarStrip assets={current.assets} bestId={shown.id} height={shotH} onPick={(id) => onPick(current.key, id)} />
        </Animated.View>
      ) : (
        <Animated.View key={shown.id} entering={FadeIn.duration(180)} pointerEvents="none" style={styles.info}>
          <View style={styles.title}>
            <Text allowFontScaling={false} style={[styles.day, { color: c.text }]}>{day}</Text>
            {shown.isFavorite ? <Icon name="star" size={17} color="#FFD60A" /> : null}
          </View>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.meta, { color: c.muted }]}>
            {[kindOf(shown), extensionOf(shown), `about ${formatBytes(shown.estBytes)}`].filter(Boolean).join('  ·  ')}
          </Text>
        </Animated.View>
      )}

      {wide ? null : (
        <View style={[styles.buttons, { left: box.x, width: box.w, bottom: edge.bottom }]}>
          {keep}{undo}{remove}
        </View>
      )}

      <Modal visible={!!whole && !covered} transparent statusBarTranslucent navigationBarTranslucent animationType={covered ? 'none' : 'fade'} onRequestClose={() => setWhole(null)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close photo" style={styles.whole} onPress={() => setWhole(null)}>
          {whole ? <AssetImage asset={whole} contentFit="contain" labelSize={22} /> : null}
          {whole?.mediaType === 'video' ? <CardVideo asset={whole} whole /> : null}
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { position: 'absolute', height: 3, borderRadius: 2, overflow: 'hidden' },
  bar: { height: 3, borderRadius: 2 },
  pick: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  whole: { flex: 1, backgroundColor: '#000000' },
  stripBox: { paddingTop: 12 },
  strip: { flexGrow: 1, justifyContent: 'center', alignItems: 'flex-end', gap: 12, paddingHorizontal: 24, paddingBottom: 2 },
  thumb: { borderRadius: 18, borderWidth: 3, padding: 2 },
  shot: { flex: 1, borderRadius: 13, overflow: 'hidden' },
  mark: {
    position: 'absolute', right: -7, top: -7, width: 28, height: 28, borderRadius: 14, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  stays: {
    position: 'absolute', left: 14, bottom: 14, height: 30, borderRadius: 15, paddingHorizontal: 12, gap: 6,
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.62)',
  },
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  // Hangs below, so Delete stays level with Keep.
  sideUndo: { position: 'absolute', top: 106 },
  side: { width: 170, alignItems: 'center' },
  card: { position: 'absolute', borderRadius: 24, boxShadow: '0px 6px 22px rgba(0,0,0,0.28)' },
  photo: { flex: 1, overflow: 'hidden', borderRadius: 24, backgroundColor: '#1C1C1E' },
  shade: { backgroundColor: '#000000' },
  /** Parts dark photos from each other and from a black screen. */
  edge: { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  info: { height: INFO_H, alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingHorizontal: 20 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  day: { fontWeight: '700', fontSize: 26, includeFontPadding: false },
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
  stampNote: { color: '#FFFFFF', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  stampText: { fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  buttons: { position: 'absolute', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22, height: BUTTON_H },
  choice: { width: 84, alignItems: 'center', gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
});
