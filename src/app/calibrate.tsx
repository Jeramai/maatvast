import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { audio, micAllowed, Session } from '@/audio/engine';
import { median } from '@/audio/scoring';
import { steadyClaps } from '@/audio/take';
import { Icon } from '@/components/icon';
import { Button, Header, Segmented } from '@/components/ui';
import { type Headphones, update, useStore } from '@/store/store';
import { color, font } from '@/theme';

const BPM = 100;
const CLAPS = 8;
const MAX_BARS = 8;
const BEAT = 60 / BPM;

type Phase = 'phones' | 'ready' | 'running' | 'done' | 'failed' | 'denied';

export default function Calibrate() {
  useKeepAwake();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headphones = useStore((s) => s.headphones);
  const quiet = useStore((s) => s.quiet);
  const { mode } = useLocalSearchParams<{ mode?: 'tap' | 'voice' }>();
  const tapMode = mode ? mode === 'tap' : quiet;
  const [phase, setPhase] = useState<Phase>('phones');
  const [count, setCount] = useState(0);
  const [beatOn, setBeatOn] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const session = useRef<Session | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  useEffect(
    () => () => {
      stopTimer();
      session.current?.cancel();
    },
    [],
  );

  const clicksFor = (start: number) => Array.from({ length: MAX_BARS * 4 }, (_, i) => start + i * BEAT);

  const start = async () => {
    if (!tapMode && !(await micAllowed())) {
      setPhase('denied');
      return;
    }
    setCount(0);
    setResult(null);
    const s = new Session({
      backing: { beatId: 'bounce', bpm: BPM, tick: true, countIn: true, bars: MAX_BARS, clicksOnly: true },
      latency: 0,
      listen: !tapMode,
      onOnset: () => {
        if (s.start === 0) return;
        const run = steadyClaps(s.onsets, clicksFor(s.start));
        setCount(Math.min(CLAPS, run.length));
        if (run.length >= CLAPS) finish(s, run);
      },
    });
    session.current = s;
    await s.begin();
    setPhase('running');
    timer.current = setInterval(() => {
      const now = audio().currentTime;
      const sinceBeat = (now - s.start + 4 * BEAT) % BEAT;
      setBeatOn(sinceBeat < 0.12);
      if (now >= s.end + 0.4) finish(s, []);
    }, 30);
  };

  const finish = async (s: Session, live: number[]) => {
    if (session.current !== s) return;
    stopTimer();
    session.current = null;
    const done = await s.finish();
    const final = steadyClaps(done.onsets, clicksFor(done.start));
    const run = final.length >= CLAPS ? final : live;
    const latency = run.length >= CLAPS ? median(run) : null;
    if (latency === null) {
      setPhase('failed');
      return;
    }
    setResult(Math.max(0, Math.round(latency * 1000)));
    setCount(CLAPS);
    setPhase('done');
  };

  const accept = () => {
    if (result !== null) update(tapMode ? { tapLatencyMs: result } : { latencyMs: result });
    router.back();
  };

  const onPhones = phase === 'phones';
  const padLabel = (phase === 'running' && (tapMode ? 'Tik hier' : 'Tik of klap')) || (phase === 'done' && `${result} ms`) || (phase === 'failed' && 'Te weinig') || 'Start';

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header back="close" onBack={() => router.back()} title="Vertraging meten" />
      <View style={styles.steps}>
        <View style={[styles.stepItem, onPhones && styles.stepOn]}>
          <View style={[styles.stepBadge, !onPhones && styles.stepDone]}>
            {onPhones ? <Text style={styles.stepN}>1</Text> : <Icon name="check" size={16} color={color.bg} strokeWidth={3} />}
          </View>
          <Text style={styles.stepText}>Koptelefoon</Text>
        </View>
        <View style={[styles.stepItem, !onPhones && styles.stepOn]}>
          <View style={styles.stepBadge}>
            <Text style={styles.stepN}>2</Text>
          </View>
          <Text style={styles.stepText}>{tapMode ? 'Tik mee' : 'Klap mee'}</Text>
        </View>
      </View>

      {onPhones ? (
        <>
          <Text style={styles.title}>Zet je koptelefoon op</Text>
          <Text style={styles.body}>
            {tapMode ? 'Met een koptelefoon hoort niemand de klik.' : 'Zonder koptelefoon hoort de microfoon de beat. Dan klopt de score niet.'}
          </Text>
          <Segmented<Headphones>
            options={[
              { value: 'wired', label: 'Bedraad' },
              { value: 'bluetooth', label: 'Bluetooth' },
            ]}
            value={headphones}
            onChange={(v) => update({ headphones: v })}
          />
          <View style={styles.spacer} />
          <Button size="lg" label="Verder" onPress={() => setPhase('ready')} />
        </>
      ) : (
        <>
          <Text style={styles.title}>{tapMode ? 'Tik mee op de klik' : 'Klap mee op de tik'}</Text>
          <View style={styles.padWrap}>
            <View style={[styles.ring, beatOn && styles.ringOn]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tik"
                disabled={!tapMode || phase !== 'running'}
                onPressIn={(e) => session.current?.tap(e.nativeEvent.timestamp)}
                style={({ pressed }) => [styles.pad, phase === 'failed' && { backgroundColor: color.late }, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.padCount}>
                  {count}/{CLAPS}
                </Text>
                <Text style={styles.padLabel}>{padLabel}</Text>
              </Pressable>
            </View>
          </View>
          {phase === 'failed' && (
            <Text style={styles.body}>{tapMode ? 'Te weinig tikken op de klik. Tik op elke klik.' : 'Ik hoorde te weinig klappen. Klap harder, dicht bij de telefoon.'}</Text>
          )}
          {phase === 'denied' && (
            <Button label="Geef toegang tot de microfoon" variant="outline" onPress={() => Linking.openSettings()} />
          )}
          <View style={styles.dots}>
            {Array.from({ length: CLAPS }, (_, i) => (
              <View key={i} style={[styles.dot, i < count && { backgroundColor: color.lime }]} />
            ))}
          </View>
          <View style={styles.actions}>
            <Button
              label={phase === 'ready' ? 'Start' : 'Opnieuw'}
              variant={phase === 'ready' ? 'primary' : 'outline'}
              disabled={phase === 'running'}
              onPress={start}
              style={styles.action}
            />
            {phase !== 'ready' && <Button label="Doorgaan" disabled={phase !== 'done'} onPress={accept} style={styles.action} />}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 24 },
  steps: { flexDirection: 'row', gap: 10 },
  stepItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 14, borderRadius: 14, backgroundColor: color.card, borderWidth: 2, borderColor: color.card },
  stepOn: { borderColor: color.lime },
  stepBadge: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: color.lime, alignItems: 'center', justifyContent: 'center' },
  stepDone: { backgroundColor: color.lime },
  stepN: { fontFamily: font.bold, fontSize: 13, color: color.lime },
  stepText: { fontFamily: font.semibold, fontSize: 15, color: color.text },
  title: { fontFamily: font.display, fontSize: 34, lineHeight: 36, letterSpacing: -0.5, color: color.text },
  body: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: color.muted },
  spacer: { flex: 1 },
  padWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 220, height: 220, borderRadius: 110, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  ringOn: { borderColor: color.lime },
  pad: { width: 200, height: 200, borderRadius: 100, backgroundColor: color.lime, alignItems: 'center', justifyContent: 'center', gap: 4 },
  padCount: { fontFamily: font.display, fontSize: 44, lineHeight: 48, color: color.bg },
  padLabel: { fontFamily: font.bold, fontSize: 15, color: color.bg },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { flex: 1, height: 8, borderRadius: 4, backgroundColor: color.empty },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
