import { StyleSheet, Text, View } from 'react-native';

import { color, font } from '@/theme';

const SNARES = new Set([4, 12]);

/** Two rows of eight 16th steps; each slot shows the syllable that lands on it. */
export function FlowGrid({ slots, syllables = [] }: { slots: number[]; syllables?: string[] }) {
  const at = new Map(slots.map((step, i) => [step, i]));
  return (
    <View style={styles.grid}>
      {[0, 8].map((from) => (
        <View key={from} style={styles.row}>
          {Array.from({ length: 8 }, (_, k) => {
            const step = from + k;
            const index = at.get(step);
            const slot = index !== undefined;
            const text = slot ? syllables[index] : undefined;
            return (
              <View key={step} style={[styles.cell, slot && styles.slot, text !== undefined && styles.filled, SNARES.has(step) && styles.snare]}>
                {text !== undefined ? (
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.text}>
                    {text}
                  </Text>
                ) : (
                  step % 4 === 0 && <Text style={styles.beat}>{step / 4 + 1}</Text>
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function FlowStrip({ slots }: { slots: number[] }) {
  return (
    <View style={styles.strip}>
      {Array.from({ length: 16 }, (_, step) => (
        <View key={step} style={[styles.stripCell, slots.includes(step) && { backgroundColor: SNARES.has(step) ? color.lime : color.text }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 6 },
  row: { flexDirection: 'row', gap: 4 },
  cell: { flex: 1, height: 40, borderRadius: 8, backgroundColor: color.sunk, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  slot: { backgroundColor: color.card },
  filled: { backgroundColor: color.raised },
  snare: { borderWidth: 2, borderColor: color.limeDim },
  text: { fontFamily: font.bold, fontSize: 13, color: color.text },
  beat: { fontFamily: font.bold, fontSize: 12, color: color.faint },
  strip: { flexDirection: 'row', gap: 2, height: 8 },
  stripCell: { flex: 1, borderRadius: 2, backgroundColor: color.empty },
});
