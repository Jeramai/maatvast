import type { ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Switch, Text, View, type ViewStyle } from 'react-native';

import { color, font } from '@/theme';

import { Icon, type IconName } from './icon';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: 'lg' | 'md';
};

export function Button({ label, onPress, variant = 'primary', icon, disabled, style, size = 'md' }: ButtonProps) {
  const primary = variant === 'primary';
  const fg = primary ? color.bg : color.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'lg' && styles.buttonLg,
        primary ? styles.primary : styles.outline,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon && <Icon name={icon} size={20} color={disabled ? color.faint : fg} />}
      <Text style={[styles.buttonText, size === 'lg' && styles.buttonTextLg, { color: disabled ? color.faint : fg }]}>{label}</Text>
    </Pressable>
  );
}

type RoundProps = { icon: IconName; label: string; onPress: () => void; size?: number };

export function RoundButton({ icon, label, onPress, size = 44 }: RoundProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.pressed]}
    >
      <Icon name={icon} size={20} color={color.text} />
    </Pressable>
  );
}

export function Header({ onBack, back = 'back', kicker, title, right }: { onBack: () => void; back?: 'back' | 'close'; kicker?: string; title: string; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <RoundButton icon={back} label={back === 'close' ? 'Sluiten' : 'Terug'} onPress={onBack} />
      <View style={styles.headerText}>
        {kicker && <Text style={styles.kicker}>{kicker}</Text>}
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function Chip({ label, icon, onPress }: { label: string; icon?: IconName; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
      {icon && <Icon name={icon} size={16} color={color.text} />}
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

export function StatBoxes({ hit, early, late, off, big }: { hit: number; early: number; late: number; off: number; big?: boolean }) {
  const items = [
    { value: hit, label: 'Raak', tone: color.lime },
    { value: early, label: 'Te vroeg', tone: color.early },
    { value: late, label: 'Te laat', tone: color.late },
    { value: off, label: 'Ernaast', tone: color.off },
  ];
  return (
    <View style={styles.stats}>
      {items.map((item) => (
        <View key={item.label} style={styles.stat}>
          <Text style={[styles.statValue, { color: item.tone, fontSize: big ? 26 : 24 }]}>{item.value}</Text>
          <Text style={styles.statLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, on && styles.segmentOn]}
          >
            <Text style={[styles.segmentText, { color: on ? color.bg : color.muted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: color.lime, false: color.raised }} thumbColor={color.text} />
    </View>
  );
}

export function Tip({ text, tone }: { text: string; tone: 'late' | 'early' | 'good' }) {
  const tones = {
    late: { bg: color.lateBg, fg: color.lateText },
    early: { bg: color.earlyBg, fg: color.earlyText },
    good: { bg: color.limeBg, fg: color.lime },
  };
  return <Text style={[styles.tip, { backgroundColor: tones[tone].bg, color: tones[tone].fg }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  buttonLg: { height: 60, borderRadius: 30 },
  primary: { backgroundColor: color.lime },
  outline: { borderWidth: 2, borderColor: color.outline },
  disabled: { backgroundColor: color.sunk, borderColor: color.sunk },
  pressed: { opacity: 0.8 },
  buttonText: { fontFamily: font.bold, fontSize: 16 },
  buttonTextLg: { fontSize: 18 },
  round: { backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1 },
  kicker: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  headerTitle: { fontFamily: font.bold, fontSize: 20, color: color.text },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: color.card,
  },
  chipText: { fontFamily: font.semibold, fontSize: 14, color: color.text },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, gap: 2, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: color.card },
  statValue: { fontFamily: font.display },
  statLabel: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  segmented: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 16, backgroundColor: color.card },
  segment: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: color.lime },
  segmentText: { fontFamily: font.bold, fontSize: 15 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 60,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: color.card,
  },
  rowLabel: { fontFamily: font.semibold, fontSize: 16, color: color.text },
  tip: { padding: 16, borderRadius: 16, fontFamily: font.semibold, fontSize: 16, lineHeight: 22, overflow: 'hidden' },
});
