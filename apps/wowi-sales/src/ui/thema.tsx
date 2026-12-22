import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Platform, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';
import type { Terminart } from '@/domain/typen';
import { useStore } from '@/store';

/** Unternehmensfarben laut wowi-energy-solutions.eu: Orange #F59C00, Nachtblau #0D1C28, dazu das Petrol der Bildwelt. */
export const MARKE = { orange: '#F59C00', orangeTief: '#E07F00', nacht: '#0D1C28', petrol: '#2FB5C4' };

const dunkel = {
  hell: false, grund: '#000000', karte: '#14181C', karteOben: '#1A2026', erhoben: '#20272E', linie: 'rgba(255,255,255,0.09)', spur: 'rgba(255,255,255,0.10)',
  text: '#F6F8FA', leise: '#A3ADB7', matt: '#7F8A95', akzent: MARKE.orange, akzentText: MARKE.orange, aufAkzent: '#1A1000', gut: '#3CCB7F', schlecht: '#FF6B5E', petrol: MARKE.petrol, glas: 'rgba(16,20,24,0.72)', schleier: 'rgba(0,0,0,0.6)',
};
export type Farben = typeof dunkel;
const hell: Farben = {
  hell: true, grund: '#F2F4F6', karte: '#FFFFFF', karteOben: '#FFFFFF', erhoben: '#EEF1F4', linie: 'rgba(13,28,40,0.10)', spur: 'rgba(13,28,40,0.09)',
  text: MARKE.nacht, leise: '#4D5B67', matt: '#66737F', akzent: MARKE.orange, akzentText: '#955800', aufAkzent: '#1A1000', gut: '#12804A', schlecht: '#C5352B', petrol: '#0F7C89', glas: 'rgba(255,255,255,0.78)', schleier: 'rgba(13,28,40,0.4)',
};

export const ABSTAND = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };
export const RADIUS = { klein: 10, mittel: 14, karte: 22, blatt: 30 };
export const SCHRIFT = { normal: 'NunitoSans_400Regular', mittel: 'NunitoSans_600SemiBold', fett: 'NunitoSans_700Bold', stark: 'NunitoSans_800ExtraBold' } as const;
export const GROESSE = { riese: 40, gross: 30, titel: 24, kopf: 18, text: 15, klein: 13, winzig: 11 } as const;

/** Terminfarben. Jede Art trägt zusätzlich ein eigenes Symbol, die Farbe steht nie allein. */
export const TERMINFARBE: Record<Terminart, string> = { kunde: '#F59C00', aussen: '#2FB5C4', rueckruf: '#3CCB7F', wiedervorlage: '#8E9BFF', erinnerung: '#E889C4', geburtstag: '#FF7F6B', sonstig: '#8A96A1' };

const Kontext = createContext<Farben>(dunkel);
export function Thema({ children }: { children: ReactNode }) {
  const wahl = useStore((s) => s.einstellungen.design), system = useColorScheme();
  const f = (wahl === 'system' ? system === 'light' : wahl === 'hell') ? hell : dunkel;
  return <Kontext.Provider value={f}>{children}</Kontext.Provider>;
}
export const useFarben = () => useContext(Kontext);

/** Sichere Ränder. Im Browser gibt es keine Dynamic Island, die Prüfung kann sie über `__raender` nachstellen. */
export function useRaender(): EdgeInsets {
  const echt = useSafeAreaInsets();
  if (Platform.OS !== 'web') return echt;
  const probe = (globalThis as { __raender?: EdgeInsets }).__raender;
  return probe ?? { top: Math.max(12, echt.top), bottom: Math.max(10, echt.bottom), left: 0, right: 0 };
}
/** Unter 375 Punkten Breite rücken Ränder und Ringe etwas zusammen. Auf dem Tablet bleibt die Spalte handbreit. */
export function useMass() {
  const { width, height } = useWindowDimensions();
  return useMemo(() => { const breite = Math.min(width, 520); return { breite, hoehe: height, rand: breite < 375 ? 12 : 16, eng: breite < 375, inhalt: breite - (breite < 375 ? 24 : 32) }; }, [width, height]);
}
