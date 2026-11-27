import { BottomSheet } from '@expo/ui';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { meaning } from '@/data/meanings';
import { learnAdd } from '@/store/store';
import { color, font } from '@/theme';

export type WordAction = { label: string; onPress: () => void; danger?: boolean };

type Open = (word: string, actions?: WordAction[]) => void;

const WordSheetContext = createContext<Open>(() => {});

export function useWordSheet(): Open {
  return useContext(WordSheetContext);
}

export function WordSheetProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ word: string; actions: WordAction[] } | null>(null);
  const show = useCallback<Open>((word, actions = []) => {
    if (meaning(word)) learnAdd([word]);
    setOpen({ word, actions });
  }, []);
  const close = () => setOpen(null);
  const found = open ? meaning(open.word) : null;

  return (
    <WordSheetContext.Provider value={show}>
      {children}
      <BottomSheet isPresented={open !== null} onDismiss={close} containerColor={color.panel} scrimColor="rgba(0,0,0,0.6)">
        {open && (
          <View style={styles.body}>
            <Text style={styles.word}>{open.word}</Text>
            {found?.base && <Text style={styles.base}>vorm van {found.base}</Text>}
            <Text style={[styles.meaning, !found && { color: color.muted }]}>{found?.text ?? 'Geen betekenis gevonden.'}</Text>
            {open.actions.length > 0 && (
              <View style={styles.actions}>
                {open.actions.map((a) => (
                  <Pressable
                    key={a.label}
                    accessibilityRole="button"
                    onPress={() => {
                      close();
                      a.onPress();
                    }}
                    style={({ pressed }) => [styles.action, a.danger && styles.danger, pressed && { backgroundColor: color.raised }]}
                  >
                    <Text style={[styles.actionText, a.danger && { color: color.late }]}>{a.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}
      </BottomSheet>
    </WordSheetContext.Provider>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 32 },
  word: { fontFamily: font.display, fontSize: 34, lineHeight: 40, color: color.text },
  base: { fontFamily: font.semibold, fontSize: 14, color: color.muted },
  meaning: { fontFamily: font.medium, fontSize: 18, lineHeight: 26, color: color.text },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 12 },
  action: { height: 48, paddingHorizontal: 20, borderRadius: 24, borderWidth: 2, borderColor: color.outline, justifyContent: 'center' },
  danger: { borderColor: color.late },
  actionText: { fontFamily: font.bold, fontSize: 16, color: color.text },
});
