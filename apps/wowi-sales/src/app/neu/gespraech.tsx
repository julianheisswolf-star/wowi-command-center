import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarCheck, PhoneMissed, ThumbsDown, UserCheck, UserX, type LucideIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import type { Ergebnis } from '@/domain/typen';
import { tagVon, uhrzeit } from '@/domain/zeit';
import { haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { useTermine } from '@/store/abgeleitet';
import { Abschnitt, Chip, Druck, Eingabe, Karte, Knopf, T, Trenner, Umbruch, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

const ERGEBNIS: Record<Ergebnis, { name: string; Icon: LucideIcon; farbe: string }> = {
  'nicht-erreicht': { name: 'Nicht erreicht', Icon: PhoneMissed, farbe: '#8A96A1' }, zentrale: { name: 'Nur Zentrale', Icon: UserX, farbe: '#8E9BFF' },
  entscheider: { name: 'Entscheider erreicht', Icon: UserCheck, farbe: '#2FB5C4' }, termin: { name: 'Termin vereinbart', Icon: CalendarCheck, farbe: '#3CCB7F' }, 'kein-interesse': { name: 'Kein Interesse', Icon: ThumbsDown, farbe: '#FF7F6B' },
};
/** Firma antippen oder eingeben, Ergebnis antippen, fertig. Das Ergebnis speichert sofort und zählt den Tagesfortschritt mit. */
export default function Gespraech() {
  const p = useLocalSearchParams<{ firma?: string }>(), router = useRouter(), f = useFarben(), termine = useTermine(), { gespraeche, angebote } = useStore((s) => s.daten), neu = useStore((s) => s.neuesGespraech), melde = useOberflaeche((s) => s.melde);
  const [firma, setzeFirma] = useState(p.firma ?? ''), [person, setzePerson] = useState(''), [notiz, setzeNotiz] = useState(''), [fehlt, zeigeFehlt] = useState(false);
  const heute = tagVon(new Date()), vorschlaege = useMemo(() => [...new Set([...termine.filter((t) => tagVon(new Date(t.start)) === heute).map((t) => t.firma), ...gespraeche.map((g) => g.firma), ...angebote.map((a) => a.firma)].filter((x): x is string => !!x))].slice(0, 5), [termine, gespraeche, angebote, heute]);
  const speichern = (ergebnis: Ergebnis) => {
    if (!firma.trim()) { zeigeFehlt(true); return; }
    neu({ firma: firma.trim(), person: person.trim() || undefined, notiz: notiz.trim() || undefined, ergebnis });
    haptik.erfolg(); melde('Gespräch gespeichert');
    if (ergebnis === 'termin') { router.replace({ pathname: '/neu/termin', params: { firma: firma.trim() } }); return; }
    setzeFirma(''); setzePerson(''); setzeNotiz(''); zeigeFehlt(false);
  };
  return (
    <Seite blatt titel="Gespräch">
      <Eingabe titel="Unternehmen" value={firma} onChangeText={(t) => { setzeFirma(t); zeigeFehlt(false); }} autoFocus={!p.firma} autoCapitalize="words" fehler={fehlt ? 'Mit wem hast du gesprochen?' : null} />
      {!firma && vorschlaege.length > 0 && <Umbruch>{vorschlaege.map((v) => <Chip key={v} titel={v} onPress={() => setzeFirma(v)} />)}</Umbruch>}
      <Eingabe titel="Notiz (Mikrofon der Tastatur zum Diktieren)" value={notiz} onChangeText={setzeNotiz} multiline />
      <Eingabe titel="Ansprechpartner" value={person} onChangeText={setzePerson} autoCapitalize="words" />
      <View style={{ gap: 8 }}>
        <T g="klein" s="mittel" ton="leise">Ergebnis antippen speichert</T>
        {(Object.keys(ERGEBNIS) as Ergebnis[]).map((k) => { const e = ERGEBNIS[k]; return <Druck key={k} name={e.name} hit={0} onPress={() => speichern(k)} style={{ minHeight: 52, borderRadius: 14, backgroundColor: f.erhoben, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 }}><e.Icon size={20} color={f.hell ? f.text : e.farbe} /><T s="fett">{e.name}</T></Druck>; })}
      </View>
      {gespraeche.length > 0 && <Abschnitt titel="Zuletzt"><Karte style={{ paddingVertical: 4 }}>{gespraeche.slice(0, 4).map((g, i) => <View key={g.id}>{i > 0 && <Trenner />}<Zeile Icon={ERGEBNIS[g.ergebnis].Icon} farbe={ERGEBNIS[g.ergebnis].farbe} titel={g.firma} unter={g.notiz ?? ERGEBNIS[g.ergebnis].name} rechts={uhrzeit(new Date(g.zeit))} /></View>)}</Karte></Abschnitt>}
    </Seite>
  );
}
