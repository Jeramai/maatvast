import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { TabScreen } from '@/components/tab-screen';
import { removeTake, type Take, useStore } from '@/store/store';
import { color, font } from '@/theme';
import { clock, shortDate } from '@/utils/format';

type Filter = 'all' | 'drills' | 'verses';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Alles' },
  { value: 'drills', label: 'Oefeningen' },
  { value: 'verses', label: 'Verses' },
];

const matches: Record<Filter, (t: Take) => boolean> = {
  all: () => true,
  drills: (t) => t.kind === 'drill',
  verses: (t) => t.kind !== 'drill',
};

function scoreColor(pct: number): string {
  if (pct >= 80) return color.lime;
  if (pct >= 60) return color.text;
  return color.late;
}

export default function Takes() {
  const router = useRouter();
  const takes = useStore((s) => s.takes);
  const [filter, setFilter] = useState<Filter>('all');
  const trend = takes.slice(0, 7).reverse();
  const change = trend.length > 1 ? trend[trend.length - 1].pct - trend[0].pct : 0;
  const list = takes.filter(matches[filter]);

  const confirmRemove = (t: Take) =>
    Alert.alert('Opname wissen?', `${t.title}, ${shortDate(t.date)}`, [
      { text: 'Annuleer', style: 'cancel' },
      { text: 'Wis', style: 'destructive', onPress: () => removeTake(t.id) },
    ]);

  return (
    <TabScreen>
      <Text style={styles.title}>Opnames</Text>
      {trend.length > 0 && (
        <View style={styles.chart}>
          <View style={styles.chartHead}>
            <Text style={styles.chartTitle}>Raak per sessie</Text>
            {trend.length > 1 && (
              <Text style={[styles.change, { color: change >= 0 ? color.lime : color.late }]}>
                {change >= 0 ? '+' : ''}
                {change}%
              </Text>
            )}
          </View>
          <View style={styles.bars}>
            {trend.map((t, i) => (
              <View key={t.id} style={styles.barCol}>
                <Text style={styles.barValue}>{t.pct}</Text>
                <View style={[styles.bar, { height: 4 + (t.pct / 100) * 64, backgroundColor: i === trend.length - 1 ? color.lime : color.outline }]} />
              </View>
            ))}
          </View>
        </View>
      )}
      <View style={styles.filters}>
        {filters.map((f) => {
          const on = f.value === filter;
          return (
            <Pressable
              key={f.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setFilter(f.value)}
              style={[styles.filter, on && { backgroundColor: color.lime }]}
            >
              <Text style={[styles.filterText, { color: on ? color.bg : color.muted }]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {list.length === 0 && <Text style={styles.empty}>Nog geen opnames. Start een oefening op Vandaag.</Text>}
      <View style={styles.list}>
        {list.map((t) => (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            onPress={() => router.push(`/result/${t.id}`)}
            onLongPress={() => confirmRemove(t)}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.itemIcon}>
              <Icon name="play" size={18} color={color.text} />
            </View>
            <View style={styles.itemText}>
              <Text style={styles.itemTitle} numberOfLines={1}>
                {t.title}
              </Text>
              <Text style={styles.itemMeta}>
                {shortDate(t.date)} · {clock(t.duration)} · {t.backing.bpm} BPM{t.input === 'tap' ? ' · Stil' : ''}
              </Text>
            </View>
            <Text style={[styles.itemScore, { color: scoreColor(t.pct) }]}>{t.pct}%</Text>
          </Pressable>
        ))}
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  chart: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: color.card },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  chartTitle: { fontFamily: font.semibold, fontSize: 15, color: color.text },
  change: { fontFamily: font.bold, fontSize: 14 },
  bars: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', height: 88 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barValue: { fontFamily: font.semibold, fontSize: 11, color: color.muted },
  bar: { width: '100%', borderRadius: 6 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: -8 },
  filter: { height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: color.card, justifyContent: 'center' },
  filterText: { fontFamily: font.semibold, fontSize: 14 },
  empty: { fontFamily: font.medium, fontSize: 15, color: color.muted },
  list: { gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 12, paddingRight: 14, borderRadius: 16, backgroundColor: color.card },
  itemIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.raised, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, gap: 2 },
  itemTitle: { fontFamily: font.semibold, fontSize: 16, color: color.text },
  itemMeta: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  itemScore: { fontFamily: font.display, fontSize: 17 },
});
