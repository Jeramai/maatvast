import { useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { TabScreen } from '@/components/tab-screen';
import { Button } from '@/components/ui';
import { byAlbum, newSong, type Song } from '@/data/songs';
import { addSong, removeSong, useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function Songs() {
  const router = useRouter();
  const songs = useStore((s) => s.songs);
  const groups = byAlbum(songs);

  const create = (album = '') => {
    const song = newSong(album);
    addSong(song);
    router.push(`/song/${song.id}`);
  };

  const confirmRemove = (song: Song) =>
    Alert.alert('Nummer wissen?', song.title, [
      { text: 'Annuleer', style: 'cancel' },
      { text: 'Wis', style: 'destructive', onPress: () => removeSong(song.id) },
    ]);

  return (
    <TabScreen footer={<Button size="lg" icon="plus" label="Nieuw nummer" onPress={() => create()} />}>
      <Text style={styles.title}>Nummers</Text>
      {songs.length === 0 && <Text style={styles.empty}>Nog geen nummers.</Text>}
      {groups.map((g) => (
        <View key={g.album || '-'} style={styles.group}>
          <View style={styles.groupHead}>
            <Text style={styles.album}>{g.album || 'Zonder album'}</Text>
            {g.album !== '' && (
              <Pressable accessibilityRole="button" accessibilityLabel={`Nummer toevoegen aan ${g.album}`} hitSlop={8} onPress={() => create(g.album)}>
                <Icon name="plus" size={20} color={color.lime} />
              </Pressable>
            )}
          </View>
          {g.songs.map((song, i) => {
            const lines = song.lines.filter((l) => l.trim()).length;
            return (
              <Pressable
                key={song.id}
                accessibilityRole="button"
                onPress={() => router.push(`/song/${song.id}`)}
                onLongPress={() => confirmRemove(song)}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}
              >
                <Text style={styles.track}>{i + 1}</Text>
                <View style={styles.itemText}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {song.title}
                  </Text>
                  <Text style={styles.itemMeta}>{lines === 1 ? '1 regel' : `${lines} regels`}</Text>
                </View>
                <Icon name="next" size={18} color={color.muted} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  empty: { fontFamily: font.medium, fontSize: 15, color: color.muted },
  group: { gap: 10 },
  groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  album: { fontFamily: font.bold, fontSize: 18, color: color.text },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, backgroundColor: color.card },
  track: { width: 22, fontFamily: font.display, fontSize: 16, color: color.muted },
  itemText: { flex: 1, gap: 2 },
  itemTitle: { fontFamily: font.semibold, fontSize: 17, color: color.text },
  itemMeta: { fontFamily: font.regular, fontSize: 14, color: color.muted },
});
