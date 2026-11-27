import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePlayback } from '@/hooks/use-playback';
import type { Take } from '@/store/store';
import { color, font } from '@/theme';
import { clock } from '@/utils/format';

import { Icon } from './icon';

export function TakePlayer({ take }: { take: Take }) {
  const { wave, playing, progress, error, toggle } = usePlayback(take);
  if (!take.path) return null;
  const played = Math.round(progress * wave.length);
  return (
    <View style={styles.player}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Stop' : 'Luister terug'}
        onPress={toggle}
        style={({ pressed }) => [styles.play, pressed && { opacity: 0.85 }]}
      >
        <Icon name={playing ? 'stop' : 'play'} size={22} color={color.bg} />
      </Pressable>
      {error ? (
        <Text style={styles.error}>Deze opname is niet meer te openen.</Text>
      ) : (
        <View style={styles.wave}>
          {wave.map((v, i) => (
            <View key={i} style={[styles.waveBar, { height: 6 + v * 30, backgroundColor: i < played ? color.lime : color.outline }]} />
          ))}
        </View>
      )}
      <Text style={styles.time}>{clock(playing ? progress * take.duration : take.duration)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  player: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 12, paddingRight: 16, borderRadius: 18, backgroundColor: color.card },
  play: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.text, alignItems: 'center', justifyContent: 'center' },
  wave: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, height: 36 },
  waveBar: { flex: 1, borderRadius: 2 },
  error: { flex: 1, fontFamily: font.medium, fontSize: 14, color: color.muted },
  time: { fontFamily: font.semibold, fontSize: 14, color: color.muted, fontVariant: ['tabular-nums'] },
});
