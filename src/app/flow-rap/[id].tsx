import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FlowStrip } from '@/components/flow-grid';
import { RunScreen } from '@/components/run-screen';
import { FLOW_TEMPO, type Flow, SWITCH_BARS, flowLines, flowTake } from '@/data/flows';
import { useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function FlowRap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const saved = useStore((s) => s.flowLines);
  const tempo = useStore((s) => s.tempo[id]) ?? FLOW_TEMPO;
  const tick = useStore((s) => s.tick);
  const linesOf = (f: Flow) => flowLines(saved[f.id], f);

  const take = flowTake(id, linesOf);
  if (!take) return <Redirect href="/flows" />;
  if (take.missing) return <Redirect href={`/flow/${take.missing.id}`} />;
  const { bars, parts } = take;

  return (
    <RunScreen
      key={`${tempo.beatId}-${tempo.bpm}-${tick}`}
      tempoKey={id}
      kicker="Level 4"
      lines={bars.map((b) => b.text)}
      config={{
        kind: 'flow',
        refId: id,
        title: take.title,
        lyrics: bars,
        backing: { beatId: tempo.beatId, bpm: tempo.bpm, tick, countIn: true, bars: bars.length },
        onSaved: (takeId) => router.replace(`/result/${takeId}`),
      }}
      top={
        parts.length > 1
          ? (line) => {
              const now = line >= SWITCH_BARS ? 1 : 0;
              return (
                <View style={styles.parts}>
                  {parts.map((f, i) => (
                    <View key={f.id} style={[styles.part, i === now && line >= 0 && styles.partOn]}>
                      <Text numberOfLines={1} style={[styles.partTitle, i === now && line >= 0 && { color: color.lime }]}>
                        {f.title}
                      </Text>
                      <FlowStrip slots={f.slots} />
                    </View>
                  ))}
                </View>
              );
            }
          : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  parts: { flexDirection: 'row', gap: 10 },
  part: { flex: 1, gap: 8, padding: 12, borderRadius: 14, backgroundColor: color.card },
  partOn: { padding: 10, borderWidth: 2, borderColor: color.lime },
  partTitle: { fontFamily: font.bold, fontSize: 14, color: color.muted },
});
