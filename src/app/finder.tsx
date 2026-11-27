import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header, Segmented } from '@/components/ui';
import { useWordSheet } from '@/components/word-sheet';
import { blockedFor } from '@/data/blocks';
import { latestSong, toggleWord } from '@/data/songs';
import { lastWord } from '@/data/syllables';
import { findRhymes, type Rhymes } from '@/data/words';
import { markNoRhyme, updateSong, useStore } from '@/store/store';
import { color, font } from '@/theme';

type Tab = keyof Rhymes;

export default function Finder() {
  const params = useLocalSearchParams<{ song?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const songs = useStore((s) => s.songs);
  const song = songs.find((x) => x.id === params.song) ?? latestSong(songs);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('perfect');
  const noRhyme = useStore((s) => s.noRhyme);
  const target = lastWord(query);
  const rhymes = findRhymes(query, 80, blockedFor(noRhyme, target));
  const sheet = useWordSheet();
  const menu = (w: string) =>
    sheet(w, [
      { label: 'Zoek rijm', onPress: () => setQuery(w) },
      { label: 'Rijmt niet', danger: true, onPress: () => markNoRhyme(target, w) },
    ]);
  const list = rhymes[tab];

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Header onBack={() => router.back()} kicker={song ? song.title : 'Level 3'} title="Rijmzoeker" />
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="search"
          placeholder="Typ een woord"
          placeholderTextColor={color.faint}
          style={styles.input}
        />
        <Segmented<Tab>
          options={[
            { value: 'perfect', label: `Rijm ${rhymes.perfect.length}` },
            { value: 'double', label: `Dubbel ${rhymes.double.length}` },
            { value: 'vowel', label: `Klinker ${rhymes.vowel.length}` },
          ]}
          value={tab}
          onChange={setTab}
        />
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
          {query.trim() !== '' && list.length === 0 && <Text style={styles.empty}>Geen woorden gevonden.</Text>}
          <View style={styles.words}>
            {list.map((w) => {
              const saved = song?.bank.includes(w) ?? false;
              return (
                <Pressable
                  key={w}
                  accessibilityRole="button"
                  accessibilityState={{ selected: saved }}
                  accessibilityHint="Lang drukken opent meer opties"
                  onPress={() => (song ? updateSong(song.id, (x) => ({ bank: toggleWord(x.bank, w) })) : setQuery(w))}
                  onLongPress={() => menu(w)}
                  style={({ pressed }) => [styles.word, saved && styles.wordSaved, pressed && styles.wordOn]}
                >
                  <Text style={[styles.wordText, saved && { color: color.lime }]}>{w}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20 },
  fill: { flex: 1, gap: 16 },
  input: { height: 56, paddingHorizontal: 18, borderRadius: 16, borderWidth: 2, borderColor: color.lime, backgroundColor: color.card, fontFamily: font.semibold, fontSize: 19, color: color.text },
  body: { gap: 12, paddingTop: 4 },
  empty: { fontFamily: font.medium, fontSize: 15, color: color.muted },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  word: { height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: color.card, justifyContent: 'center' },
  wordOn: { backgroundColor: color.raised },
  wordSaved: { borderWidth: 2, borderColor: color.lime },
  wordText: { fontFamily: font.semibold, fontSize: 16, color: color.text },
});
