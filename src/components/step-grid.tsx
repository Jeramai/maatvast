import { StyleSheet, Text, View } from 'react-native';

import { color, font } from '@/theme';

export type StepCell = { text?: string; italic?: boolean; slot?: boolean; tone?: string; now?: boolean };

const SNARES = new Set([4, 12]);

/** Two rows of eight 16th steps; empty beat cells show their beat number. */
export function StepGrid({ cells, size = 40 }: { cells: StepCell[]; size?: number }) {
  return (
    <View style={styles.grid}>
      {[0, 8].map((from) => (
        <View key={from} style={styles.row}>
          {Array.from({ length: 8 }, (_, k) => {
            const step = from + k;
            const cell = cells[step] ?? {};
            const filled = cell.text !== undefined;
            return (
              <View
                key={step}
                style={[styles.cell, { height: size }, cell.slot && styles.slot, filled && styles.filled, SNARES.has(step) && styles.snare, cell.now && styles.now]}
              >
                {filled ? (
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[styles.text, cell.italic && styles.italic, cell.tone !== undefined && { color: cell.tone }, cell.now && { color: color.bg }]}
                  >
                    {cell.text}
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

const styles = StyleSheet.create({
  grid: { gap: 6 },
  row: { flexDirection: 'row', gap: 4 },
  cell: { flex: 1, borderRadius: 8, backgroundColor: color.sunk, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  slot: { backgroundColor: color.card },
  filled: { backgroundColor: color.raised },
  snare: { borderWidth: 2, borderColor: color.limeDim },
  now: { backgroundColor: color.lime, borderColor: color.lime },
  text: { fontFamily: font.bold, fontSize: 15, color: color.text },
  italic: { fontStyle: 'italic' },
  beat: { fontFamily: font.bold, fontSize: 12, color: color.faint },
});
