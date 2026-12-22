import { NunitoSans_400Regular } from '@expo-google-fonts/nunito-sans/400Regular';
import { NunitoSans_600SemiBold } from '@expo-google-fonts/nunito-sans/600SemiBold';
import { NunitoSans_700Bold } from '@expo-google-fonts/nunito-sans/700Bold';
import { NunitoSans_800ExtraBold } from '@expo-google-fonts/nunito-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { abgleichen } from '@/services/abgleich';
import { plane } from '@/services/erinnerungen';
import { useStore } from '@/store';
import { useTermine } from '@/store/abgeleitet';
import { Dialog } from '@/ui/dialog';
import { Konfetti, Meldung } from '@/ui/effekte';
import { Schnellaktionen } from '@/ui/schnellaktionen';
import { Sperre } from '@/ui/sperre';
import { Thema, useFarben } from '@/ui/thema';
import { useZielfeier } from '@/ui/zielfeier';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Rahmen() {
  const f = useFarben(), termine = useTermine(), e = useStore((s) => s.einstellungen);
  useZielfeier();
  useEffect(() => { void abgleichen(); const s = AppState.addEventListener('change', (z) => { if (z === 'active') void abgleichen(); }); return () => s.remove(); }, []);
  useEffect(() => { const t = setTimeout(() => { void plane(termine, e).catch(() => undefined); }, 800); return () => clearTimeout(t); }, [termine, e]);
  const basis = f.hell ? DefaultTheme : DarkTheme;
  return (
    <ThemeProvider value={{ ...basis, colors: { ...basis.colors, background: f.grund, card: f.karte, text: f.text, primary: f.akzent, border: f.linie } }}>
      <StatusBar style={f.hell ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: f.grund } }}>
        <Stack.Screen name="(tabs)" />
        {(['neu/termin', 'neu/aufgabe', 'neu/gespraech', 'neu/abschluss', 'neu/memo', 'neu/scan', 'neu/rechner', 'neu/tag', 'neu/auszahlung', 'neu/angebot', 'assistent'] as const).map((n) => <Stack.Screen key={n} name={n} options={{ presentation: 'modal' }} />)}
      </Stack>
      <Schnellaktionen /><Meldung /><Konfetti /><Dialog /><Sperre />
    </ThemeProvider>
  );
}
export default function Wurzel() {
  const [schrift, fehler] = useFonts({ NunitoSans_400Regular, NunitoSans_600SemiBold, NunitoSans_700Bold, NunitoSans_800ExtraBold });
  const geladen = useStore((s) => s.geladen), bereit = (schrift || !!fehler) && geladen;
  useEffect(() => { if (bereit) void SplashScreen.hideAsync().catch(() => undefined); }, [bereit]);
  if (!bereit) return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  return <GestureHandlerRootView style={{ flex: 1 }}><Thema><Rahmen /></Thema></GestureHandlerRootView>;
}
