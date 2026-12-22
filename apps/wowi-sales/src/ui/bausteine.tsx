import { Bell, Cake, Car, Check, Phone, RotateCcw, Users, Video, CalendarDays, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { datumKurz, relativ } from '@/domain/format';
import type { Aufgabe, Termin, Terminart } from '@/domain/typen';
import { uhrzeit, type Tag } from '@/domain/zeit';
import { haptik, links } from '@/services/geraet';
import { useStore } from '@/store';
import { Druck, Knopf, Reihe, T } from './basis';
import { TERMINFARBE, useFarben } from './thema';

export const TERMINART: Record<Terminart, { name: string; Icon: LucideIcon }> = {
  kunde: { name: 'Kundentermin', Icon: Users }, aussen: { name: 'Außendienst', Icon: Car }, rueckruf: { name: 'Rückruf', Icon: Phone }, wiedervorlage: { name: 'Wiedervorlage', Icon: RotateCcw },
  erinnerung: { name: 'Erinnerung', Icon: Bell }, geburtstag: { name: 'Geburtstag', Icon: Cake }, sonstig: { name: 'Termin', Icon: CalendarDays },
};
export const PRIO = { hoch: 'Hoch', mittel: 'Mittel', niedrig: 'Niedrig' } as const;
/** Abfahrt mit eingeplanter Fahrzeit und zehn Minuten Puffer. */
export const abfahrt = (t: Termin) => (t.art === 'aussen' && t.fahrzeitMin ? new Date(Date.parse(t.start) - (t.fahrzeitMin + 10) * 60_000) : null);

export function AufgabenZeile({ a, heute, kompakt, onPress }: { a: Aufgabe; heute: Tag; kompakt?: boolean; onPress?: () => void }) {
  const f = useFarben(), hake = useStore((s) => s.hakeAb), [weg, setze] = useState(false), fertig = !!a.erledigtAm || weg;
  const prio = { hoch: f.schlecht, mittel: f.akzent, niedrig: f.matt }[a.prio];
  // Kurz stehen lassen, damit das Häkchen sichtbar ist, bevor die Aufgabe aus der Liste rückt.
  const ab = () => { if (a.quelle === 'outlook') return; haptik.erfolg(); if (a.erledigtAm) return hake(a.id); setze(true); setTimeout(() => { hake(a.id); setze(false); }, 420); };
  return (
    <Reihe style={{ minHeight: kompakt ? 34 : 56, gap: 10 }}>
      <Druck rolle="checkbox" gewaehlt={fertig} aus={a.quelle === 'outlook'} name={`${a.titel} erledigen`} onPress={ab} hit={10} style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: fertig ? f.gut : prio, backgroundColor: fertig ? f.gut : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{fertig && <Check size={15} color={f.karte} strokeWidth={3.2} />}</Druck>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T s="mittel" zeilen={1} ton={fertig ? 'leise' : 'text'} style={fertig && { textDecorationLine: 'line-through' }}>{a.titel}{kompakt && a.firma ? <T ton="leise" g="klein">{`  ${a.firma}`}</T> : null}</T>
        {!kompakt && <T g="klein" ton={!fertig && a.faellig < heute ? 'schlecht' : 'leise'} zeilen={1}>{[a.firma, a.erledigtAm ? `erledigt ${relativ(a.erledigtAm, heute).toLowerCase()}` : a.faellig < heute ? `überfällig seit ${datumKurz(a.faellig)}` : relativ(a.faellig, heute)].filter(Boolean).join(' · ')}</T>}
      </View>
      {!fertig && a.prio !== 'mittel' && <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7, backgroundColor: prio + '26' }}><T g="winzig" s="fett" ton={a.prio === 'hoch' ? 'schlecht' : 'leise'}>{PRIO[a.prio]}</T></View>}
      {onPress && <Druck onPress={onPress} name={`${a.titel} löschen`} hit={12}><T g="klein" ton="leise">Löschen</T></Druck>}
    </Reihe>
  );
}

/** Eine einzige passende Aktion je Termin: beitreten, navigieren oder anrufen. */
export function TerminAktion({ t, klein = true }: { t: Termin; klein?: boolean }) {
  if (t.teams) return <Knopf klein={klein} Icon={Video} titel={klein ? 'Teams' : 'Teams beitreten'} onPress={() => links.teams(t.teams!)} />;
  if (t.ort) return <Knopf klein={klein} Icon={Car} titel={klein ? 'Route' : 'Route in Apple Karten'} onPress={() => links.navigation(t.ort!)} />;
  if (t.telefon) return <Knopf klein={klein} Icon={Phone} titel="Anrufen" onPress={() => links.telefon(t.telefon!)} />;
  return null;
}
export const zeitspanne = (t: Termin) => (t.ganztag ? 'Ganztägig' : `${uhrzeit(new Date(t.start))} – ${uhrzeit(new Date(t.ende))}`);
export function TerminKarte({ t, onPress }: { t: Termin; onPress: () => void }) {
  const f = useFarben(), a = TERMINART[t.art], c = TERMINFARBE[t.art];
  return (
    <Druck onPress={onPress} hit={0} tief={0.985} name={`${zeitspanne(t)} ${t.titel}`} style={{ flexDirection: 'row', borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: c + (f.hell ? '1F' : '24') }}>
      <View style={{ width: 4, backgroundColor: c }} />
      <Reihe style={{ flex: 1, padding: 12, gap: 10, opacity: t.erledigt ? 0.55 : 1 }}>
        <a.Icon size={18} color={f.hell ? f.text : c} strokeWidth={2} />
        <View style={{ flex: 1, minWidth: 0 }}><T s="fett" zeilen={1} style={t.erledigt && { textDecorationLine: 'line-through' }}>{t.titel}</T><T g="klein" ton="leise" zeilen={1}>{[zeitspanne(t), t.firma].filter(Boolean).join(' · ')}</T></View>
        {t.erledigt ? <Check size={18} color={f.gut} /> : t.teams ? <Video size={17} color={f.leise} /> : null}
      </Reihe>
    </Druck>
  );
}
