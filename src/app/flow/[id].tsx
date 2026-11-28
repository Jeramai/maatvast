import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowGrid } from '@/components/flow-grid';
import { Button, Chip, Header } from '@/components/ui';
import { FLOW_TEMPO, fitLine, flowById, flowLines } from '@/data/flows';
import { lastWord, splitLine } from '@/data/syllables';
import { analyzeWord } from '@/data/words';
import { setFlowLines, useStore } from '@/store/store';
import { color, font } from '@/theme';

function rhymes(a: string, b: string | undefined): boolean {
  const x = lastWord(a);
  const y = lastWord(b ?? '');
  return Boolean(x && y && x !== y && analyzeWord(x).key === analyzeWord(y).key);
}

export default function FlowEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const flow = flowById(id);
  const saved = useStore((s) => s.flowLines[id]);
  const tempo = useStore((s) => s.tempo[id]) ?? FLOW_TEMPO;
  const [active, setActive] = useState(0);
  if (!flow) return <Redirect href="/flows" />;

  const lines = flowLines(saved, flow);
  const need = flow.slots.length;
  const fits = lines.filter((l) => fitLine(l, flow)).length;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Header
          onBack={() => router.back()}
          kicker="Level 4"
          title={flow.title}
          right={<Chip icon="headphones" label={`${tempo.bpm} BPM`} onPress={() => router.push({ pathname: '/beats', params: { key: flow.id } })} />}
        />
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <FlowGrid slots={flow.slots} syllables={splitLine(lines[active]).map((p) => p.text)} />
          <View style={styles.lines}>
            {lines.map((line, i) => {
              const count = splitLine(line).length;
              const ok = count === need;
              const rhymed = rhymes(line, lines[i - 1]) || rhymes(line, lines[i + 1]);
              return (
                <View key={i} style={[styles.line, i === active && styles.lineOn]}>
                  <Text style={[styles.lineNo, rhymed && { color: color.lime }]}>{i + 1}</Text>
                  <TextInput
                    value={line}
                    onChangeText={(t) => setFlowLines(flow.id, lines.map((l, j) => (j === i ? t : l)))}
                    onFocus={() => setActive(i)}
                    placeholder={`${need} lettergrepen`}
                    placeholderTextColor={color.faint}
                    autoCorrect={false}
                    spellCheck={false}
                    multiline
                    style={styles.input}
                  />
                  <Text
                    accessibilityLabel={`${count} van ${need} lettergrepen`}
                    style={[styles.count, ok && { color: color.lime }, count > need && { color: color.late }]}
                  >
                    {count}/{need}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
        <Button label="Rap het" icon="play" disabled={fits === 0} onPress={() => router.push(`/flow-rap/${flow.id}`)} />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20 },
  fill: { flex: 1, gap: 16 },
  body: { gap: 20, paddingTop: 4, paddingBottom: 12 },
  lines: { gap: 10 },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, backgroundColor: color.card },
  lineOn: { padding: 12, borderWidth: 2, borderColor: color.lime },
  lineNo: { width: 14, fontFamily: font.bold, fontSize: 14, lineHeight: 24, color: color.faint },
  input: { flex: 1, padding: 0, fontFamily: font.medium, fontSize: 17, lineHeight: 24, color: color.text },
  count: { fontFamily: font.semibold, fontSize: 13, lineHeight: 24, color: color.muted, fontVariant: ['tabular-nums'] },
});
