import { Award, CalendarCheck, Check, Crown, Flame, Lock, Phone, Star, Target, TrendingUp, Trophy, UserCheck, Users, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { euroKurz, zahl } from '@/domain/format';
import { auszeichnungen, serie } from '@/domain/motivation';
import { LEER } from '@/domain/typen';
import { useStore } from '@/store';
import { useHeute } from '@/store/abgeleitet';
import { Abschnitt, Balken, Karte, Reihe, T, Trenner } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { MARKE, useFarben, useMass } from '@/ui/thema';

const SYMBOL: Record<string, LucideIcon> = { 'abschluss-1': Star, 'anrufe-100': Phone, 'anrufe-1000': Phone, 'abschluss-10': Trophy, 'umsatz-1000': Crown, monatsziel: Target, jahresziel: Crown, rekord: TrendingUp };
export default function Erfolge() {
  const f = useFarben(), m = useMass(), heute = useHeute(), { tagebuch, abschluesse } = useStore((s) => s.daten), e = useStore((s) => s.einstellungen), z = e.ziele, t = tagebuch[heute] ?? LEER;
  const s = serie(tagebuch, z.tagUnternehmen, e.arbeitszeit, heute), liste = auszeichnungen(tagebuch, abschluesse, z, heute).sort((a, b) => Number(b.erreicht) - Number(a.erreicht)), geld = (n: number, art: 'zahl' | 'euro') => (art === 'euro' ? (e.verborgen ? '••••' : euroKurz(n)) : zahl(n));
  const aufgaben = [[Users, 'Unternehmen kontaktieren', t.unternehmen, z.tagUnternehmen], [UserCheck, 'Entscheider erreichen', t.entscheider, z.tagEntscheider], [CalendarCheck, 'Termine vereinbaren', t.vereinbart, z.tagTermine]] as const;
  return (
    <Seite titel="Erfolge">
      <Karte><Reihe style={{ gap: 16 }}><View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: MARKE.orange + (s.aktuell ? '30' : '14') }}><Flame size={32} color={s.aktuell ? f.akzent : f.matt} strokeWidth={1.8} /></View><View style={{ flex: 1 }}><T g="gross" s="stark">{s.aktuell === 1 ? '1 Arbeitstag' : `${s.aktuell} Arbeitstage`}</T><T g="klein" ton="leise">Tagesziel in Folge. Rekord: {s.rekord}. Wochenenden, Feiertage und Urlaub zählen nicht als Pause.</T></View></Reihe></Karte>
      <Abschnitt titel="Heute"><Karte style={{ paddingVertical: 6 }}>{aufgaben.map(([Icon, name, wert, ziel], i) => <View key={name}>{i > 0 && <Trenner />}<Reihe style={{ minHeight: 62, gap: 12 }}><Icon size={20} color={wert >= ziel ? f.gut : f.leise} /><View style={{ flex: 1, gap: 6 }}><Reihe style={{ justifyContent: 'space-between' }}><T s="mittel">{ziel} {name}</T><T g="klein" s="fett">{wert}/{ziel}</T></Reihe><Balken anteil={wert / Math.max(1, ziel)} hoehe={5} name={name} farbe={wert >= ziel ? f.gut : undefined} /></View>{wert >= ziel && <Check size={19} color={f.gut} strokeWidth={2.8} />}</Reihe></View>)}</Karte></Abschnitt>
      <Abschnitt titel={`Auszeichnungen (${liste.filter((a) => a.erreicht).length} von ${liste.length})`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{liste.map((a) => { const Icon = a.erreicht ? (SYMBOL[a.id] ?? Award) : Lock; return (
          <View key={a.id} style={{ width: (m.inhalt - 10) / 2 }}><Karte style={{ gap: 8, minHeight: 148 }}><View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: a.erreicht ? MARKE.orange : f.erhoben }}><Icon size={21} color={a.erreicht ? '#1A1000' : f.matt} strokeWidth={2} /></View><T s="fett" zeilen={2} ton={a.erreicht ? 'text' : 'leise'}>{a.name}</T>{a.erreicht ? <T g="klein" ton="leise" zeilen={2}>{a.beschreibung}</T> : <View style={{ gap: 5 }}><Balken anteil={a.stand / Math.max(1, a.ziel)} hoehe={5} name={a.name} /><T g="klein" ton="leise">{geld(a.stand, a.art)} von {geld(a.ziel, a.art)}</T></View>}</Karte></View>); })}</View>
      </Abschnitt>
    </Seite>
  );
}
