import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowStrip } from '@/components/flow-grid';
import { Icon } from '@/components/icon';
import { Header } from '@/components/ui';
import { type Flow, flowLines, flowSpeed, flows, speedGoal, switchFlows, switchMissing, switchTitle, switches } from '@/data/flows';
import { passed } from '@/data/progress';
import { useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function Flows() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const best = useStore((s) => s.best);
  const saved = useStore((s) => s.flowLines);
  const linesOf = (f: Flow) => flowLines(saved[f.id], f);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <Header onBack={() => router.back()} kicker="Level 4" title="Flow" />
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}>
        {flows.map((f) => (
          <Pressable key={f.id} accessibilityRole="button" onPress={() => router.push(`/flow/${f.id}`)} style={({ pressed }) => [styles.item, pressed && { backgroundColor: color.raised }]}>
            <View style={styles.row}>
              <View style={styles.text}>
                <Text style={styles.title}>{f.title}</Text>
                <Text style={styles.meta}>{perBeat(flowSpeed(f))}</Text>
              </View>
              {best[f.id] !== undefined && <Text style={[styles.score, passed(best, f.id) && { color: color.lime }]}>{best[f.id]}%</Text>}
              <Icon name="next" size={18} color={color.muted} />
            </View>
            <FlowStrip slots={f.slots} />
          </Pressable>
        ))}
        <Text style={styles.section}>Wissel</Text>
        {switches.map((s) => {
          const missing = switchMissing(s, linesOf);
          return (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              onPress={() => router.push(missing ? `/flow/${missing.id}` : `/flow-rap/${s.id}`)}
              style={({ pressed }) => [styles.item, pressed && { backgroundColor: color.raised }]}
            >
              <View style={styles.row}>
                <View style={styles.text}>
                  <Text style={styles.title}>{switchTitle(s)}</Text>
                  <Text style={styles.meta}>{missing ? `Schrijf eerst ${missing.title}` : perBeat(speedGoal(s.id) ?? 0)}</Text>
                </View>
                {best[s.id] !== undefined && <Text style={[styles.score, passed(best, s.id) && { color: color.lime }]}>{best[s.id]}%</Text>}
                <Icon name="next" size={18} color={color.muted} />
              </View>
              <View style={styles.strips}>
                {switchFlows(s).map((f) => (
                  <FlowStrip key={f.id} slots={f.slots} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function perBeat(speed: number): string {
  return `${speed.toFixed(1).replace('.', ',')} per tel`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  list: { gap: 10, paddingTop: 4 },
  item: { gap: 14, padding: 16, borderRadius: 18, backgroundColor: color.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: font.bold, fontSize: 17, color: color.text },
  meta: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  section: { fontFamily: font.bold, fontSize: 18, color: color.text, marginTop: 14 },
  strips: { gap: 6 },
  score: { fontFamily: font.bold, fontSize: 14, color: color.muted },
});
