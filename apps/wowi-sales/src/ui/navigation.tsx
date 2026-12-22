import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarDays, ChartNoAxesCombined, House, Plus, Wallet, type LucideIcon } from 'lucide-react-native';
import { Platform, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useOberflaeche } from '@/store';
import { haptik } from '@/services/geraet';
import { Druck, T } from './basis';
import { MARKE, useFarben, useRaender } from './thema';

const TABS: Record<string, { name: string; Icon: LucideIcon }> = {
  index: { name: 'Home', Icon: House }, kalender: { name: 'Kalender', Icon: CalendarDays }, provision: { name: 'Provision', Icon: Wallet }, performance: { name: 'Performance', Icon: ChartNoAxesCombined },
};

export function Leiste({ state, navigateToTab }: BottomTabBarProps) {
  const f = useFarben(), r = useRaender(), zeige = useOberflaeche((s) => s.zeigeSchnell);
  const tab = (route: (typeof state.routes)[number]) => {
    const t = TABS[route.name]; if (!t) return null;
    const an = state.routes[state.index]?.key === route.key;
    return (
      <Druck key={route.key} rolle="tab" name={t.name} gewaehlt={an} hit={0} onPress={() => navigateToTab(route.key)} style={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        <t.Icon size={23} color={an ? f.akzentText : f.leise} strokeWidth={an ? 2.3 : 1.8} />
        <T g="winzig" s={an ? 'stark' : 'mittel'} ton={an ? 'akzentText' : 'leise'} zeilen={1}>{t.name}</T>
      </Druck>
    );
  };
  const routen = state.routes.filter((x) => TABS[x.name]);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      <BlurView intensity={Platform.OS === 'web' ? 30 : 60} tint={f.hell ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: f.glas, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: f.linie }]} />
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 5, paddingBottom: Math.max(6, r.bottom - 8), width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        {routen.slice(0, 2).map(tab)}
        <Druck name="Schnellaktionen öffnen" onPress={() => { haptik.druck(); zeige(true); }} tief={0.9} style={{ width: 66, alignItems: 'center' }}>
          <LinearGradient colors={['#FFB733', MARKE.orange, MARKE.orangeTief]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ width: 56, height: 56, borderRadius: 28, marginTop: -20, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: f.grund, boxShadow: '0px 6px 18px rgba(245,156,0,0.38)' }}>
            <Plus size={27} color="#1A1000" strokeWidth={2.7} />
          </LinearGradient>
        </Druck>
        {routen.slice(2).map(tab)}
      </View>
    </View>
  );
}
