import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { beats } from '@/audio/beats';
import { audio, playBacking, type Scheduled } from '@/audio/engine';
import { Icon } from '@/components/icon';
import { Button, Header, ToggleRow } from '@/components/ui';
import { drillById } from '@/data/drills';
import { FREE_TEMPO } from '@/data/free';
import { update, useStore } from '@/store/store';
import { color, font } from '@/theme';

const MIN = 70;
const MAX = 180;

export default function Beats() {
  const { key = 'free' } = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const drill = drillById(key);
  const fallback = drill ? { beatId: drill.beatId, bpm: drill.bpm } : FREE_TEMPO;
  const saved = useStore((s) => s.tempo[key]) ?? fallback;
  const tick = useStore((s) => s.tick);
  const [beatId, setBeatId] = useState(saved.beatId);
  const [bpm, setBpm] = useState(saved.bpm);
  const [preview, setPreview] = useState(false);
  const playing = useRef<Scheduled | null>(null);

  useEffect(() => {
    playing.current?.stop();
    playing.current = null;
    if (!preview) return;
    const ctx = audio();
    let live = true;
    ctx.resume().then(() => {
      if (live) playing.current = playBacking({ beatId, bpm, tick, countIn: false, bars: 0 }, ctx.currentTime + 0.05);
    });
    return () => {
      live = false;
      playing.current?.stop();
      playing.current = null;
    };
  }, [preview, beatId, bpm, tick]);

  const save = () => {
    update((s) => ({ tempo: { ...s.tempo, [key]: { beatId, bpm } } }));
    router.back();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header onBack={() => router.back()} title="Beat kiezen" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.tempo}>
          <Pressable accessibilityRole="button" accessibilityLabel="Langzamer" onPress={() => setBpm((b) => Math.max(MIN, b - 5))} style={styles.step}>
            <Icon name="minus" color={color.text} />
          </Pressable>
          <View style={styles.bpm}>
            <Text style={styles.bpmValue}>{bpm}</Text>
            <Text style={styles.bpmLabel}>BPM</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Sneller" onPress={() => setBpm((b) => Math.min(MAX, b + 5))} style={styles.step}>
            <Icon name="plus" color={color.text} />
          </Pressable>
        </View>
        <View style={styles.list}>
          {beats.map((b) => {
            const on = b.id === beatId;
            return (
              <Pressable
                key={b.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setBeatId(b.id)}
                style={[styles.beat, { borderColor: on ? color.lime : color.card }]}
              >
                <View style={[styles.tile, { backgroundColor: on ? color.lime : color.raised }]}>
                  {[0.4, 0.9, 0.6, 1].map((h, i) => (
                    <View key={i} style={[styles.tileBar, { height: `${h * 100}%`, backgroundColor: on ? color.bg : color.muted }]} />
                  ))}
                </View>
                <View style={styles.beatText}>
                  <Text style={styles.beatName}>{b.name}</Text>
                  <Text style={styles.beatMeta}>
                    {b.style} · {b.bpm}
                  </Text>
                </View>
                {on && <Icon name="check" color={color.lime} strokeWidth={3} />}
              </Pressable>
            );
          })}
        </View>
        <ToggleRow label="Luister mee" value={preview} onChange={setPreview} />
        <ToggleRow label="Metronoom-tik" value={tick} onChange={(v) => update({ tick: v })} />
      </ScrollView>
      <Button size="lg" label="Gebruik deze beat" onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  body: { gap: 22, paddingTop: 6, paddingBottom: 12 },
  tempo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 20, backgroundColor: color.card },
  step: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.raised, alignItems: 'center', justifyContent: 'center' },
  bpm: { alignItems: 'center' },
  bpmValue: { fontFamily: font.display, fontSize: 56, lineHeight: 60, color: color.text, fontVariant: ['tabular-nums'] },
  bpmLabel: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  list: { gap: 10 },
  beat: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, borderWidth: 2, backgroundColor: color.card },
  tile: { width: 44, height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3, paddingVertical: 10, paddingHorizontal: 8 },
  tileBar: { width: 4, borderRadius: 2 },
  beatText: { flex: 1, gap: 2 },
  beatName: { fontFamily: font.semibold, fontSize: 17, color: color.text },
  beatMeta: { fontFamily: font.regular, fontSize: 14, color: color.muted },
});
