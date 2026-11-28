import { StyleSheet, View } from 'react-native';

import { type StepCell, StepGrid } from '@/components/step-grid';
import type { Flow } from '@/data/flows';
import { color } from '@/theme';

const SNARES = new Set([4, 12]);

/** The pattern on the 16-step grid; each slot shows the syllable that lands on it. */
export function FlowGrid({ flow, syllables = [] }: { flow: Flow; syllables?: string[] }) {
  const at = new Map(flow.slots.map((step, i) => [step, i]));
  const adlibs = new Map((flow.adlibs ?? []).map((a) => [a.step, a.text]));
  const cells = Array.from({ length: 16 }, (_, step): StepCell => {
    const adlib = adlibs.get(step);
    if (adlib) return { text: adlib, italic: true, tone: color.lime, slot: true };
    const index = at.get(step);
    return { slot: index !== undefined, text: index === undefined ? undefined : syllables[index] };
  });
  return <StepGrid cells={cells} />;
}

function stripColor(flow: Flow, step: number): string | undefined {
  if (flow.adlibs?.some((a) => a.step === step)) return color.limeDim;
  if (!flow.slots.includes(step)) return undefined;
  return SNARES.has(step) ? color.lime : color.text;
}

export function FlowStrip({ flow }: { flow: Flow }) {
  return (
    <View style={styles.strip}>
      {Array.from({ length: 16 }, (_, step) => {
        const fill = stripColor(flow, step);
        return <View key={step} style={[styles.stripCell, fill !== undefined && { backgroundColor: fill }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: 2, height: 8 },
  stripCell: { flex: 1, borderRadius: 2, backgroundColor: color.empty },
});
