import { useRouter } from 'expo-router';
import { Award, ChevronDown, ChevronUp, Eye, EyeOff, PenLine } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { datumKurz, euroKurz, monatName, prozent, vorzeichen, zahl } from '@/domain/format';
import { auswertung, besterMonat, umsatzIn, vergleichsspanne, verlauf, zielFuer, type Auswertung } from '@/domain/kennzahlen';
import { zielstand } from '@/domain/status';
import { plusTage, spanne, type Spanne, type Zeitraum } from '@/domain/zeit';
import { useStore } from '@/store';
import { useHeute } from '@/store/abgeleitet';
import { Abschnitt, Ansicht, Balken, Chip, Druck, Karte, Reihe, Rund, T, Titelzeile, Trenner, useBetrag } from '@/ui/basis';
import { Liniendiagramm, Trichter } from '@/ui/diagramme';
import { MARKE, useFarben, useMass } from '@/ui/thema';
import { Zeitwahl } from '@/ui/zeitwahl';

type Art = Zeitraum | 'frei';
const FILTER: { wert: Art; name: string }[] = [{ wert: 'tag', name: 'Heute' }, { wert: 'woche', name: 'Woche' }, { wert: 'monat', name: 'Monat' }, { wert: 'quartal', name: 'Quartal' }, { wert: 'jahr', name: 'Jahr' }, { wert: 'frei', name: 'Individuell' }];
type Wert = Exclude<{ [K in keyof Auswertung]: Auswertung[K] extends number ? K : never }[keyof Auswertung], 'umsatz'>;
/** Die ersten vier stehen immer da, der Rest klappt auf. */
const WERTE: { k: Wert; name: string }[] = [{ k: 'anrufe', name: 'Anrufe' }, { k: 'entscheider', name: 'Entscheider erreicht' }, { k: 'durchgefuehrt', name: 'Termine durchgeführt' }, { k: 'gewonnen', name: 'Gewonnene Aufträge' }, { k: 'unternehmen', name: 'Unternehmen' }, { k: 'vereinbart', name: 'Termine vereinbart' }, { k: 'angebote', name: 'Angebote erstellt' }, { k: 'verloren', name: 'Verlorene Aufträge' }];
const QUOTEN: { k: keyof Auswertung['quoten']; name: string }[] = [{ k: 'anrufEntscheider', name: 'Anruf zu Entscheider' }, { k: 'entscheiderTermin', name: 'Entscheider zu Termin' }, { k: 'terminAngebot', name: 'Termin zu Angebot' }, { k: 'angebotAbschluss', name: 'Angebot zu Abschluss' }, { k: 'terminAbschluss', name: 'Termin zu Abschluss' }];

function Vergleich({ neu, alt, umgekehrt }: { neu: number; alt: number; umgekehrt?: boolean }) {
  if (!alt) return <T g="klein" ton="leise">{neu ? 'neu' : 'unverändert'}</T>;
  const d = (neu - alt) / alt, gut = umgekehrt ? d < 0 : d > 0;
  return <T g="klein" s="fett" ton={Math.abs(d) < 0.005 ? 'leise' : gut ? 'gut' : 'schlecht'}>{vorzeichen(d, prozent)}</T>;
}
const Punkt = ({ farbe, strich }: { farbe: string; strich?: boolean }) => <View style={{ width: 14, height: strich ? 0 : 3, borderRadius: 2, backgroundColor: strich ? undefined : farbe, borderTopWidth: strich ? 2 : 0, borderColor: farbe, borderStyle: 'dashed' }} />;

export default function Performance() {
  const f = useFarben(), m = useMass(), heute = useHeute(), router = useRouter(), betrag = useBetrag();
  const { tagebuch, abschluesse } = useStore((s) => s.daten), e = useStore((s) => s.einstellungen), setze = useStore((s) => s.setze);
  const [art, setzeArt] = useState<Art>('monat'), [frei, setzeFrei] = useState<Spanne>(() => ({ von: plusTage(heute, -13), bis: heute })), [mehr, zeigeMehr] = useState(false), [i, lies] = useState<number | null>(null);
  const x = useMemo(() => {
    const s = art === 'frei' ? frei : spanne(art, heute), v = vergleichsspanne(art, s, heute, e.arbeitszeit), ziel = zielFuer(art, s, e.ziele, e.arbeitszeit);
    return { s, jetzt: auswertung(tagebuch, abschluesse, s, e.arbeitszeit, heute), vor: auswertung(tagebuch, abschluesse, v, e.arbeitszeit, heute), stand: zielstand(umsatzIn(abschluesse, s), ziel, s, heute, e.arbeitszeit, e.status), punkte: verlauf(abschluesse, ziel, s, heute, e.arbeitszeit), bester: besterMonat(abschluesse) };
  }, [art, frei, heute, tagebuch, abschluesse, e]);
  const { jetzt, vor, stand, punkte } = x, n = punkte.length, p = i === null ? null : punkte[i];
  const ende = punkte[n - 1]?.prognose, marken = n > 1 ? [...new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1])].map((k) => ({ i: k, text: art === 'jahr' || art === 'quartal' ? datumKurz(punkte[k]!.tag).split(' ').slice(1).join(' ') : `${Number(punkte[k]!.tag.slice(8))}.${Number(punkte[k]!.tag.slice(5, 7))}.` })) : [];
  return (
    <Ansicht kopf={<>
      <Titelzeile titel="Performance" rechts={<><Rund Icon={e.verborgen ? EyeOff : Eye} name={e.verborgen ? 'Beträge zeigen' : 'Beträge ausblenden'} onPress={() => setze({ verborgen: !e.verborgen })} /><Rund Icon={PenLine} name="Tageswerte erfassen" onPress={() => router.push('/neu/tag')} /></>} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -m.rand, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: m.rand, gap: 8 }}>{FILTER.map((w) => <Chip key={w.wert} titel={w.name} an={art === w.wert} onPress={() => { setzeArt(w.wert); lies(null); }} />)}</ScrollView>
    </>}>
      {art === 'frei' && <View style={{ gap: 8 }}>
        <Zeitwahl titel="Von" tag={frei.von} onTag={(von) => { lies(null); setzeFrei({ von, bis: von > frei.bis ? von : frei.bis }); }} />
        <Zeitwahl titel="Bis" tag={frei.bis} onTag={(bis) => { lies(null); setzeFrei({ von: bis < frei.von ? bis : frei.von, bis }); }} />
      </View>}
      <Karte style={{ gap: 12 }}>
        <Reihe style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><T g="klein" ton="leise" zeilen={1}>{p ? datumKurz(p.tag) : 'Umsatz'}</T><T g="gross" s="stark" passend>{betrag(p ? (p.ist ?? p.prognose ?? 0) : jetzt.umsatz)}</T><T g="klein" ton="leise" zeilen={1}>{p ? `${p.ist === null ? 'Prognose, ' : ''}Soll ${betrag(p.soll, euroKurz)}` : `Ziel ${betrag(stand.ziel, euroKurz)} · ${prozent(stand.erreicht)}`}</T></View>
          {!p && <View style={{ alignItems: 'flex-end' }}><Vergleich neu={jetzt.umsatz} alt={vor.umsatz} /><T g="winzig" ton="leise">gleicher Stand davor</T></View>}
        </Reihe>
        {n > 1 ? <Liniendiagramm key={art} breite={m.inhalt - 32} verborgen={e.verborgen} name={`Umsatzverlauf, Ist ${betrag(jetzt.umsatz)}, Ziel ${betrag(stand.ziel)}`} onAblesen={lies} marken={marken} linien={[{ name: 'Ist', farbe: MARKE.orange, werte: punkte.map((q) => q.ist) }, { name: 'Soll', farbe: f.matt, werte: punkte.map((q) => q.soll), art: 'strich' }, { name: 'Prognose', farbe: f.petrol, werte: punkte.map((q) => q.prognose), art: 'punkte' }]} /> : <Balken anteil={stand.erreicht} name="Tagesziel" />}
        {n > 1 && <Reihe style={{ gap: 16 }}>{([['Ist', MARKE.orange, false], ['Soll', f.matt, true], ['Prognose', f.petrol, true]] as const).map(([t, c, s]) => <Reihe key={t} style={{ gap: 6 }}><Punkt farbe={c} strich={s} /><T g="klein" ton="leise">{t}</T></Reihe>)}{ende != null && stand.tageRest > 0 && <T g="klein" s="fett" ton="petrol" style={{ marginLeft: 'auto' }} zeilen={1}>{betrag(ende, euroKurz)}</T>}</Reihe>}
      </Karte>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {WERTE.slice(0, mehr ? 8 : 4).map(({ k, name }) => <View key={k} style={{ width: (m.inhalt - 10) / 2 }}><Karte style={{ padding: 14, gap: 2 }}><T g="klein" ton="leise" zeilen={1}>{name}</T><Reihe style={{ justifyContent: 'space-between', alignItems: 'baseline' }}><T g="titel" s="stark">{zahl(jetzt[k])}</T><Vergleich neu={jetzt[k]} alt={vor[k]} umgekehrt={k === 'verloren'} /></Reihe></Karte></View>)}
      </View>
      <Druck onPress={() => zeigeMehr(!mehr)} name={mehr ? 'Weniger Kennzahlen' : 'Alle Kennzahlen'} style={{ minHeight: 36, alignItems: 'center', justifyContent: 'center' }}><Reihe><T g="klein" s="fett" ton="akzentText">{mehr ? 'Weniger anzeigen' : 'Alle Kennzahlen'}</T>{mehr ? <ChevronUp size={16} color={f.akzentText} /> : <ChevronDown size={16} color={f.akzentText} />}</Reihe></Druck>

      <Abschnitt titel="Vertriebstrichter"><Karte><Trichter breite={m.inhalt - 32} stufen={[{ name: 'Anrufe', wert: jetzt.anrufe }, { name: 'Entscheider', wert: jetzt.entscheider }, { name: 'Termine', wert: jetzt.durchgefuehrt }, { name: 'Angebote', wert: jetzt.angebote }, { name: 'Abschlüsse', wert: jetzt.gewonnen }].map((s, k, a) => ({ ...s, quote: k && a[k - 1]!.wert ? prozent(s.wert / a[k - 1]!.wert) : undefined }))} /></Karte></Abschnitt>
      <Abschnitt titel="Quoten"><Karte style={{ gap: 14 }}>{QUOTEN.map(({ k, name }) => { const q = jetzt.quoten[k]; return <View key={k} style={{ gap: 6 }}><Reihe style={{ justifyContent: 'space-between' }}><T g="klein" ton="leise">{name}</T><T s="fett">{q === null ? '–' : prozent(q)}</T></Reihe><Balken anteil={q ?? 0} name={name} hoehe={5} farbe={k === 'terminAbschluss' ? undefined : f.petrol} /></View>; })}</Karte></Abschnitt>
      <Abschnitt titel="Produktivität"><Karte style={{ gap: 12 }}>
        {([['Durchschnittlicher Auftragswert', jetzt.auftragswert === null ? '–' : betrag(jetzt.auftragswert)], ['Umsatz pro Arbeitstag', jetzt.proArbeitstag === null ? '–' : betrag(jetzt.proArbeitstag)], ['Nötig pro verbleibendem Arbeitstag', stand.proTag === null ? '–' : stand.fehlt ? betrag(stand.proTag) : 'Ziel erreicht']] as const).map(([t, w], k) => <View key={t} style={{ gap: 12 }}>{k > 0 && <Trenner />}<Reihe style={{ justifyContent: 'space-between' }}><T ton="leise" g="klein" style={{ flex: 1 }}>{t}</T><T s="fett">{w}</T></Reihe></View>)}
        <Trenner />
        <Reihe style={{ gap: 12 }}><Award size={24} color={f.akzent} strokeWidth={1.8} /><View style={{ flex: 1 }}><T g="klein" ton="leise">Persönliche Bestleistung</T><T s="fett" zeilen={1}>{x.bester ? monatName(x.bester.monat) : 'Noch offen'}</T></View>{x.bester && <T s="stark" ton="akzentText">{betrag(x.bester.umsatz)}</T>}</Reihe>
      </Karte></Abschnitt>
    </Ansicht>
  );
}
