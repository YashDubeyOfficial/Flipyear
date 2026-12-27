import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';

import { ArcWheel, type ArcItem } from '@/components/ui/ArcWheel';
import { GlassButton, Icon } from '@/components/ui/Chrome';
import { ThemeButton } from '@/components/ui/ThemeButton';
import { YearCard, yearCardSize } from '@/components/book/YearCard';
import { YearOverview } from '@/components/book/YearOverview';
import { suggestedCandidates, useLibrary } from '@/lib/media';
import { leftPane, useStage } from '@/hooks/useStage';
import { useRecheckAccess } from '@/hooks/useRecheckAccess';
import { useTheme } from '@/theme/themes';

/** Home: the year wheel. Tap the selected book to open it. Wide windows show the year beside it. */
export default function Home() {
  const { status, years, assets, scan, limited, chooseMorePhotos } = useLibrary();
  useRecheckAccess();
  const theme = useTheme();
  const full = useStage();
  const { box, edge } = full;
  // An open iPhone Duo or a tablet on its side: wheel on the left, the year's months on the right.
  const wide = box.w >= 700 && box.w > box.h * 1.1;
  const wheelW = Math.min(box.w * 0.48, 560);
  const stage = wide ? leftPane(full, wheelW) : full;
  const { unit } = stage;
  const [selected, setSelected] = useState(0);

  useEffect(() => { if (status === 'idle') scan(); }, [status, scan]);

  const items = useMemo<ArcItem[]>(
    () => years.map((g) => ({ key: String(g.year), label: String(g.year), ...yearCardSize(unit) })),
    [years, unit],
  );
  const shown = years[Math.min(selected, years.length - 1)];
  // Beside the wheel, Clean Up belongs to the year on show; otherwise to the whole library.
  const pool = wide && shown ? shown.assets : assets;
  const suggestion = useMemo(() => suggestedCandidates(pool)[0] ?? pool[0], [pool]);

  if (status !== 'ready' || !years.length) {
    const busy = status === 'scanning' || status === 'idle';
    const noneShared = status === 'ready' && limited;
    const action = status === 'denied' ? 'Open Settings' : noneShared ? 'Choose photos' : 'Try again';
    const act = () => (status === 'denied' ? Linking.openSettings() : noneShared ? chooseMorePhotos() : scan());
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        {busy ? <ActivityIndicator color={theme.text} size="large" /> : null}
        <Text style={[styles.message, { color: theme.muted }]}>
          {busy
            ? 'Building your flipbooks…'
            : status === 'denied'
              ? 'Flipsy needs access to your photos.'
              : status === 'error'
                ? 'Your photo library could not be read.'
                : noneShared
                  ? 'You have not shared any photos with Flipsy yet.'
                  : 'No photos yet. Take a few and come back.'}
        </Text>
        {busy ? null : (
          <GlassButton
            label={action}
            onPress={act}
            style={{ paddingHorizontal: 22 }}>
            <Text style={[styles.buttonText, { color: theme.text }]}>{action}</Text>
          </GlassButton>
        )}
      </View>
    );
  }

  const open = (year: number, month?: number) =>
    router.push({ pathname: '/year/[year]', params: month ? { year, month } : { year } });
  const cleanUp = () =>
    router.push({ pathname: '/cleanup', params: { year: suggestion.year, month: suggestion.month } });

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ArcWheel
        items={items}
        stage={stage}
        cardX={0.677}
        labelColor={theme.text}
        bg={theme.bg}
        fadeTop={wide ? undefined : edge.top + 72}
        fadeBottom={wide ? 0 : edge.bottom + 130}
        onSelect={setSelected}
        onPressSelected={(i) => open(years[i].year)}
        renderCard={(i) => <YearCard group={years[i]} unit={unit} />}
      />
      {wide ? (
        <View style={[styles.pane, { left: box.x + wheelW + 12, right: edge.right, top: edge.top - 6, bottom: edge.bottom }]}>
          <YearOverview
            group={shown}
            text={theme.text}
            muted={theme.muted}
            onOpen={(month) => open(shown.year, month)}
            cleanUpMonth={suggestion.month}
            onCleanUp={cleanUp}
          />
        </View>
      ) : (
          <View style={{ position: 'absolute', bottom: edge.bottom, right: edge.right }}>
            <GlassButton label="Clean up suggested photos" onPress={cleanUp} style={styles.cleanUp}>
              <Icon name="sparkles" size={19} />
              <Text style={[styles.buttonText, { color: theme.text }]}>Clean Up</Text>
            </GlassButton>
          </View>
      )}
      <View style={[styles.top, { top: edge.top, right: edge.right }]}>
        <GlassButton label="Albums" onPress={() => router.push('/albums')}><Icon name="photos" size={22} /></GlassButton>
        <GlassButton label="Bin" onPress={() => router.push('/bin')}><Icon name="trash" size={21} /></GlassButton>
        <GlassButton label="Settings" onPress={() => router.push('/settings')}><Icon name="person" size={22} /></GlassButton>
        <ThemeButton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  pane: { position: 'absolute' },
  top: { position: 'absolute', flexDirection: 'row', gap: 10 },
  cleanUp: { height: 54, borderRadius: 27, paddingHorizontal: 21 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 32 },
  message: { fontSize: 16, textAlign: 'center' },
  buttonText: { fontWeight: '600', fontSize: 16 },
});
