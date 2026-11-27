import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { WordSheetProvider } from '@/components/word-sheet';
import { warmUp } from '@/data/words';
import { load, useStore } from '@/store/store';
import { color } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ ArchivoBlack_400Regular, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const ready = useStore((s) => s.ready);

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!fontsLoaded || !ready) return;
    SplashScreen.hideAsync();
    const id = setTimeout(warmUp, 800);
    return () => clearTimeout(id);
  }, [fontsLoaded, ready]);

  if (!fontsLoaded || !ready) return null;

  return (
    <WordSheetProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="levels" options={{ animation: 'none' }} />
        <Stack.Screen name="songs" options={{ animation: 'none' }} />
        <Stack.Screen name="takes" options={{ animation: 'none' }} />
        <Stack.Screen name="beats" options={{ presentation: 'modal' }} />
      </Stack>
    </WordSheetProvider>
  );
}
