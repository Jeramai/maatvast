import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowStrip } from '@/components/flow-grid';
import { Icon } from '@/components/icon';
import { Header } from '@/components/ui';
import { flowSpeed, flows } from '@/data/flows';
import { passed } from '@/data/progress';
import { useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function Flows() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const best = useStore((s) => s.best);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <Header onBack={() => router.back()} kicker="Level 4" title="Flow" />
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}>
        {flows.map((f) => (
          <Pressable key={f.id} accessibilityRole="button" onPress={() => router.push(`/flow/${f.id}`)} style={({ pressed }) => [styles.item, pressed && { backgroundColor: color.raised }]}>
            <View style={styles.row}>
              <View style={styles.text}>
                <Text style={styles.title}>{f.title}</Text>
                <Text style={styles.meta}>{`${flowSpeed(f).toFixed(1).replace('.', ',')} per tel`}</Text>
              </View>
              {best[f.id] !== undefined && <Text style={[styles.score, passed(best, f.id) && { color: color.lime }]}>{best[f.id]}%</Text>}
              <Icon name="next" size={18} color={color.muted} />
            </View>
            <FlowStrip slots={f.slots} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  list: { gap: 10, paddingTop: 4 },
  item: { gap: 14, padding: 16, borderRadius: 18, backgroundColor: color.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: font.bold, fontSize: 17, color: color.text },
  meta: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  score: { fontFamily: font.bold, fontSize: 14, color: color.muted },
});
