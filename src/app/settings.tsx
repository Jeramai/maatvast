import { useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header, Segmented, ToggleRow } from '@/components/ui';
import { type Headphones, update, useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function Settings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headphones = useStore((s) => s.headphones);
  const latencyMs = useStore((s) => s.latencyMs);
  const tapLatencyMs = useStore((s) => s.tapLatencyMs);
  const quiet = useStore((s) => s.quiet);
  const goalMin = useStore((s) => s.goalMin);
  const tick = useStore((s) => s.tick);
  const noRhyme = useStore((s) => s.noRhyme);
  const restore = () =>
    Alert.alert('Alle rijmen herstellen?', undefined, [
      { text: 'Annuleer', style: 'cancel' },
      { text: 'Herstel', onPress: () => update({ noRhyme: [] }) },
    ]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <Header onBack={() => router.back()} title="Instellingen" />
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Koptelefoon</Text>
          <Segmented<Headphones>
            options={[
              { value: 'wired', label: 'Bedraad' },
              { value: 'bluetooth', label: 'Bluetooth' },
            ]}
            value={headphones}
            onChange={(v) => update({ headphones: v })}
          />
          {headphones === 'bluetooth' && <Text style={styles.warn}>Bluetooth geeft meer vertraging. Meet de vertraging opnieuw.</Text>}
          <LatencyRow label="Vertraging stem" value={latencyMs} onMeasure={() => router.push({ pathname: '/calibrate', params: { mode: 'voice' } })} />
          <LatencyRow label="Vertraging tik" value={tapLatencyMs} onMeasure={() => router.push({ pathname: '/calibrate', params: { mode: 'tap' } })} />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Oefenen</Text>
          <View style={styles.goal}>
            <Text style={styles.rowLabel}>Dagdoel</Text>
            <Segmented<5 | 10 | 15>
              options={[
                { value: 5, label: '5 min' },
                { value: 10, label: '10 min' },
                { value: 15, label: '15 min' },
              ]}
              value={goalMin}
              onChange={(v) => update({ goalMin: v })}
            />
          </View>
          <ToggleRow label="Stille modus" value={quiet} onChange={(v) => update({ quiet: v })} />
          <ToggleRow label="Metronoom-tik" value={tick} onChange={(v) => update({ tick: v })} />
          {noRhyme.length > 0 && (
            <View style={styles.row}>
              <View>
                <Text style={styles.rowLabel}>Geen rijm</Text>
                <Text style={styles.rowMeta}>{noRhyme.length === 1 ? '1 paar' : `${noRhyme.length} paren`}</Text>
              </View>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={restore}>
                <Text style={styles.link}>Herstel</Text>
              </Pressable>
            </View>
          )}
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bronnen</Text>
          <Text style={styles.source}>Woordenlijst: FrequencyWords door Hermit Dave (OpenSubtitles, CC BY-SA 4.0) en OpenTaal (BSD). Uitspraak: Wiktionary via kaikki.org (CC BY-SA 4.0).</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function LatencyRow({ label, value, onMeasure }: { label: string; value: number | null; onMeasure: () => void }) {
  return (
    <View style={styles.row}>
      <View>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowMeta}>{value === null ? 'Nog niet gemeten' : `${value} ms`}</Text>
      </View>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onMeasure}>
        <Text style={styles.link}>{value === null ? 'Meten' : 'Opnieuw meten'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  body: { gap: 24, paddingTop: 8 },
  section: { gap: 10 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 14, color: color.muted },
  warn: { padding: 14, borderRadius: 14, overflow: 'hidden', backgroundColor: color.lateBg, color: color.lateText, fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 60, paddingHorizontal: 16, borderRadius: 16, backgroundColor: color.card },
  rowLabel: { fontFamily: font.semibold, fontSize: 16, color: color.text },
  rowMeta: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  link: { fontFamily: font.bold, fontSize: 15, color: color.lime },
  source: { padding: 16, borderRadius: 16, overflow: 'hidden', backgroundColor: color.card, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted },
  goal: { gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, backgroundColor: color.card },
});
