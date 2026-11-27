import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { scoredSyllables } from '@/data/lyrics';
import { type RunConfig, useRun } from '@/hooks/use-run';
import { update, useStore } from '@/store/store';
import { color, font, markColor } from '@/theme';
import { clock } from '@/utils/format';

import { Icon } from './icon';
import { Button, Chip, Header, Segmented, StatBoxes } from './ui';

type Props = {
  config: RunConfig;
  /** Display text per bar, used when there are no lyrics to show as syllables. */
  lines: string[];
  tempoKey: string;
  kicker?: string;
  top?: (line: number) => ReactNode;
};

const tels = [
  { n: 1, sub: 'kick' },
  { n: 2, sub: 'snare' },
  { n: 3, sub: 'kick' },
  { n: 4, sub: 'snare' },
];

export function RunScreen({ config, lines, tempoKey, kicker, top }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const quiet = useStore((s) => s.quiet);
  const calibrated = useStore((s) => (s.quiet ? s.tapLatencyMs : s.latencyMs) !== null);
  const run = useRun(config);
  const bars = config.backing.bars;
  const running = run.phase === 'running';
  const counting = running && run.pos < 0;
  const bar = Math.min(bars - 1, Math.max(0, Math.floor(run.pos / 16)));
  const step = running ? ((run.pos % 16) + 16) % 16 : -1;
  const beat = running ? Math.floor(step / 4) : -1;
  const lyric = config.lyrics?.[bar];
  const firstIndex = config.lyrics ? config.lyrics.slice(0, bar).reduce((n, b) => n + scoredSyllables(b).length, 0) : 0;
  const nextText = bar + 1 < bars ? lines[bar + 1] : '';

  const onMain = () => {
    if (running) {
      run.finish();
      return;
    }
    if (!calibrated) {
      router.push({ pathname: '/calibrate', params: { mode: quiet ? 'tap' : 'voice' } });
      return;
    }
    run.start();
  };

  const close = () => {
    run.cancel();
    router.back();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header
        back="close"
        onBack={close}
        kicker={kicker}
        title={config.title}
        right={
          <Chip
            icon="headphones"
            label={`${config.backing.bpm} BPM`}
            onPress={running ? undefined : () => router.push({ pathname: '/beats', params: { key: tempoKey } })}
          />
        }
      />
      <Text style={styles.lineNo}>{counting ? 'Aftellen' : `Regel ${bar + 1} / ${bars}`}</Text>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {!running && run.phase !== 'saving' && (
          <Segmented<'voice' | 'tap'>
            options={[
              { value: 'voice', label: 'Stem' },
              { value: 'tap', label: 'Stil' },
            ]}
            value={quiet ? 'tap' : 'voice'}
            onChange={(v) => update({ quiet: v === 'tap' })}
          />
        )}

        {top?.(running ? bar : -1)}

        <View style={styles.tels}>
          {tels.map((t, i) => {
            const now = i === beat;
            const snare = t.sub === 'snare';
            return (
              <View key={t.n} style={styles.tel}>
                <View
                  style={[
                    styles.telCircle,
                    { borderColor: snare ? color.limeDim : color.card },
                    now && styles.telNow,
                    now && counting && styles.telCount,
                  ]}
                >
                  <Text style={[styles.telText, now && { color: color.bg }]}>{t.n}</Text>
                </View>
                <Text style={styles.telSub}>{t.sub}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.panel}>
          {lyric ? (
            <View style={styles.chips}>
              {lyric.syllables.map((s, i) => {
                const index = firstIndex + scoredSyllables(lyric).indexOf(s);
                const mark = s.adlib ? undefined : run.live.marks[index];
                const current = running && !counting && s.step === step;
                const passed = running && !counting && s.step < step;
                const tone = mark ? markColor[mark] : undefined;
                return (
                  <Text
                    key={`${s.step}-${i}`}
                    style={[
                      styles.chip,
                      { marginRight: s.wordEnd ? 8 : 2 },
                      s.adlib && styles.adlib,
                      passed && !s.adlib && { color: color.muted },
                      tone && { color: tone, borderBottomColor: tone },
                      current && styles.chipNow,
                    ]}
                  >
                    {s.text}
                  </Text>
                );
              })}
            </View>
          ) : (
            <Text style={styles.freeLine}>{lines[bar] ?? ''}</Text>
          )}
          {nextText ? <Text style={styles.next}>{nextText}</Text> : null}
        </View>

        <View style={styles.strip}>
          {Array.from({ length: 16 }, (_, i) => {
            const height = (i % 8 === 4 && 40) || (i % 8 === 0 && 28) || 14;
            const bg = (i === step && color.lime) || (i < step && color.played) || color.empty;
            return <View key={i} style={[styles.stripBar, { height, backgroundColor: bg }]} />;
          })}
        </View>

        <StatBoxes hit={run.live.hit} early={run.live.early} late={run.live.late} big />

        {run.phase === 'noHeadphones' && (
          <View style={styles.denied}>
            <Text style={styles.deniedText}>Sluit je koptelefoon aan. Dan hoort niemand de beat.</Text>
            <Button label="Start zonder koptelefoon" variant="outline" onPress={() => run.start(true)} />
          </View>
        )}

        {run.phase === 'denied' && (
          <View style={styles.denied}>
            <Text style={styles.deniedText}>Maatvast heeft je microfoon nodig om je timing te meten.</Text>
            <Button label="Open instellingen" variant="outline" onPress={() => Linking.openSettings()} />
          </View>
        )}
      </ScrollView>

      {quiet && running && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tik"
          onPressIn={(e) => run.tap(e.nativeEvent.timestamp)}
          style={({ pressed }) => [styles.pad, pressed && styles.padDown]}
        >
          <Text style={styles.padText}>Tik</Text>
        </Pressable>
      )}

      <View style={styles.controls}>
        <View style={styles.clock}>
          <View style={[styles.recDot, !running && { backgroundColor: color.outline }]} />
          <Text style={styles.clockText}>{clock(run.elapsed)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={running ? 'Stop en bekijk score' : 'Start'}
          disabled={run.phase === 'saving'}
          onPress={onMain}
          style={({ pressed }) => [styles.main, pressed && { opacity: 0.85 }]}
        >
          {run.phase === 'saving' ? <ActivityIndicator color={color.bg} /> : <Icon name={running ? 'stop' : 'play'} size={32} color={color.bg} />}
        </Pressable>
        <View style={styles.clock} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 8 },
  lineNo: { fontFamily: font.regular, fontSize: 13, color: color.muted, marginLeft: 56, marginTop: -6 },
  body: { gap: 24, paddingTop: 16, paddingBottom: 16 },
  tels: { flexDirection: 'row', justifyContent: 'space-between' },
  tel: { alignItems: 'center', gap: 6, flex: 1 },
  telCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telNow: { backgroundColor: color.lime, borderColor: color.lime },
  telCount: { backgroundColor: color.text, borderColor: color.text },
  telText: { fontFamily: font.display, fontSize: 26, color: color.text },
  telSub: { fontFamily: font.semibold, fontSize: 12, color: color.muted },
  panel: { gap: 18, paddingVertical: 20, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.panel, minHeight: 150 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  chip: {
    height: 42,
    lineHeight: 39,
    paddingHorizontal: 8,
    borderRadius: 10,
    overflow: 'hidden',
    fontFamily: font.bold,
    fontSize: 20,
    color: color.faint,
    backgroundColor: color.card,
    borderBottomWidth: 3,
    borderBottomColor: color.card,
  },
  chipNow: { backgroundColor: color.lime, color: color.bg, borderBottomColor: color.lime },
  adlib: { backgroundColor: 'transparent', borderBottomColor: 'transparent', fontStyle: 'italic' },
  freeLine: { fontFamily: font.bold, fontSize: 24, lineHeight: 31, color: color.text },
  next: { fontFamily: font.medium, fontSize: 16, color: color.faint },
  strip: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 40 },
  stripBar: { flex: 1, borderRadius: 3 },
  denied: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: color.lateBg },
  deniedText: { fontFamily: font.semibold, fontSize: 15, color: color.lateText },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clock: { width: 72, flexDirection: 'row', alignItems: 'center', gap: 8 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.rec },
  clockText: { fontFamily: font.semibold, fontSize: 15, color: color.muted, fontVariant: ['tabular-nums'] },
  pad: { height: 140, borderRadius: 24, borderWidth: 3, borderColor: color.lime, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  padDown: { backgroundColor: color.lime },
  padText: { fontFamily: font.display, fontSize: 28, color: color.muted },
  main: { width: 80, height: 80, borderRadius: 40, backgroundColor: color.lime, alignItems: 'center', justifyContent: 'center' },
});
