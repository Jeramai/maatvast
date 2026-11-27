import { type Href, usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font } from '@/theme';

import { Icon, type IconName } from './icon';

const tabs: { href: Href; path: string; label: string; icon: IconName }[] = [
  { href: '/', path: '/', label: 'Vandaag', icon: 'calendar' },
  { href: '/levels', path: '/levels', label: 'Levels', icon: 'levels' },
  { href: '/songs', path: '/songs', label: 'Nummers', icon: 'note' },
  { href: '/takes', path: '/takes', label: 'Opnames', icon: 'mic' },
];

/** A tab page: scrolling content, an optional pinned footer, and the bottom tab bar. */
export function TabScreen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
      {footer && <View style={styles.footer}>{footer}</View>}
      <View style={[styles.nav, { paddingBottom: insets.bottom + 8 }]}>
        {tabs.map((t) => {
          const on = pathname === t.path;
          const tone = on ? color.lime : color.muted;
          return (
            <Pressable
              key={t.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => !on && router.replace(t.href)}
              style={styles.tab}
            >
              <Icon name={t.icon} color={tone} />
              <Text style={[styles.tabLabel, { color: tone }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { gap: 28, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24 },
  footer: { paddingHorizontal: 20, paddingBottom: 16 },
  nav: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 10, borderTopWidth: 1, borderTopColor: color.border },
  tab: { width: 84, alignItems: 'center', gap: 4, paddingVertical: 4 },
  tabLabel: { fontFamily: font.semibold, fontSize: 12 },
});
