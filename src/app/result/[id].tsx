import { type Href, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TakePlayer } from '@/components/take-player';
import { Button, Header, StatBoxes, Tip } from '@/components/ui';
import { type Take, type TakeKind, useStore } from '@/store/store';
import { charColor, color, font } from '@/theme';

const again: Record<TakeKind, (t: Take) => Href> = {
  drill: (t) => `/drill/${t.refId}`,
  rhyme: (t) => ({ pathname: '/rap', params: { mode: 'song', id: t.refId } }),
  verse: (t) => ({ pathname: '/rap', params: { mode: 'verse', id: t.refId } }),
  breath: () => '/breath',
};

export default function Result() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const takes = useStore((s) => s.takes);
  const take = takes.find((t) => t.id === id);
  if (!take) return <Redirect href="/takes" />;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header back="close" onBack={() => router.back()} title={take.title} />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.score}>
          <Text style={styles.pct}>{take.pct}%</Text>
          <Text style={styles.pctLabel}>raak</Text>
        </View>
        <StatBoxes hit={take.hit} early={take.early} late={take.late} />
        <View style={styles.grid}>
          {take.rows.map((row, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.rowLabel}>Maat {i + 1}</Text>
              <View style={styles.cells}>
                {row.split('').map((ch, j) => (
                  <View key={j} style={[styles.cell, { backgroundColor: charColor[ch] }]} />
                ))}
              </View>
            </View>
          ))}
        </View>
        <Tip text={take.tip} tone={take.tipTone} />
        <TakePlayer take={take} />
      </ScrollView>
      <View style={styles.actions}>
        <Button label="Nog een keer" variant="outline" onPress={() => router.replace(again[take.kind](take))} style={styles.action} />
        <Button label="Volgende" onPress={() => router.back()} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  body: { gap: 22, paddingTop: 8, paddingBottom: 12 },
  score: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  pct: { fontFamily: font.display, fontSize: 84, lineHeight: 84, letterSpacing: -2, color: color.lime },
  pctLabel: { fontFamily: font.bold, fontSize: 20, color: color.text },
  grid: { gap: 10, padding: 16, borderRadius: 18, backgroundColor: color.panel },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowLabel: { width: 52, fontFamily: font.semibold, fontSize: 12, color: color.muted },
  cells: { flex: 1, flexDirection: 'row', gap: 3 },
  cell: { flex: 1, height: 18, borderRadius: 4 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
