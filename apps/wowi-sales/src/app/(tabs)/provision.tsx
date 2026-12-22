import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, Banknote, Calculator, Eye, EyeOff, Hourglass, Percent, Sparkle } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { euroKurz, monatName, prozent, satz, vorzeichen } from '@/domain/format';
import { naechsteStufe, satzBei } from '@/domain/provision';
import { monatPlus, MONATE_KURZ, teile } from '@/domain/zeit';
import { useStore } from '@/store';
import { useHeute, useProvision } from '@/store/abgeleitet';
import { Abschnitt, Ansicht, Balken, Dachlinie, Druck, Karte, Reihe, Rund, Segment, T, Titelzeile, Trenner, useBetrag, Zeile } from '@/ui/basis';
import { Saeulendiagramm, type Saeulenwert } from '@/ui/diagramme';
import { MARKE, RADIUS, useFarben, useMass } from '@/ui/thema';

const WEISS = { color: '#FFFFFF' }, HELL = { color: 'rgba(255,255,255,0.72)' };

function Hauptkarte() {
  const p = useProvision(), betrag = useBetrag(), modell = useStore((s) => s.einstellungen.provision), heute = useHeute();
  const { aktuell: a, vormonat: v } = p, plus = v.verdient > 0 ? (a.verdient - v.verdient) / v.verdient : null, Pfeil = plus !== null && plus < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <View style={{ borderRadius: RADIUS.karte, borderCurve: 'continuous', overflow: 'hidden', boxShadow: '0px 10px 28px rgba(0,0,0,0.35)' }}>
      <LinearGradient colors={['#1B3A50', MARKE.nacht, '#0A141C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Dachlinie breite={210} hoehe={126} deckkraft={0.5} />
      <View style={{ padding: 20, gap: 16 }}>
        <View><T g="klein" s="mittel" style={HELL}>Verdient im {monatName(heute.slice(0, 7)).split(' ')[0]}</T><T g="riese" s="stark" passend style={[WEISS, { letterSpacing: -0.8 }]}>{betrag(a.verdient)}</T>
          {plus !== null && <Reihe style={{ gap: 4 }}><Pfeil size={15} color={plus < 0 ? '#FF9B90' : '#6FE0A2'} strokeWidth={2.4} /><T g="klein" s="fett" style={{ color: plus < 0 ? '#FF9B90' : '#6FE0A2' }}>{vorzeichen(plus, prozent)}</T><T g="klein" style={HELL}>zum gesamten Vormonat</T></Reihe>}
        </View>
        <Reihe style={{ gap: 28 }}>
          <View><T g="klein" style={HELL}>Umsatz</T><T s="fett" style={WEISS}>{betrag(a.umsatz)}</T></View>
          <View><T g="klein" style={HELL}>Provisionssatz</T><T s="fett" style={WEISS}>{satz(satzBei(p.jahr.umsatz, modell))}</T></View>
        </Reihe>
      </View>
    </View>
  );
}

function Verlauf() {
  const f = useFarben(), p = useProvision(), heute = useHeute(), m = useMass(), betrag = useBetrag(), verborgen = useStore((s) => s.einstellungen.verborgen), abschluesse = useStore((s) => s.daten.abschluesse);
  const [art, setze] = useState<'6' | '12' | 'jahre'>('6'), [wahl, waehle] = useState<number | null>(null);
  const { jahr } = teile(heute), gezahlt = f.hell ? '#1F6F87' : MARKE.petrol;
  const { werte, titel, details } = useMemo(() => {
    if (art === 'jahre') {
      const jahre = [jahr - 1, jahr];
      const alt = Array.from({ length: 12 }, (_, i) => jahre.map((j) => p.jeMonat(`${j}-${String(i + 1).padStart(2, '0')}`).verdient));
      return { werte: alt.map((w, i): Saeulenwert => ({ name: MONATE_KURZ[i]!, kurz: MONATE_KURZ[i]![0]!, teile: [{ wert: w[0]!, farbe: f.matt }, { wert: w[1]!, farbe: MARKE.orange }] })), titel: MONATE_KURZ, details: alt.map((w) => [[String(jahr - 1), w[0]!, f.matt], [String(jahr), w[1]!, MARKE.orange]] as [string, number, string][]) };
    }
    const monate = Array.from({ length: Number(art) }, (_, i) => monatPlus(heute, i + 1 - Number(art))), staende = monate.map(p.jeMonat);
    return {
      werte: staende.map((s): Saeulenwert => { const k = MONATE_KURZ[Number(s.monat.slice(5)) - 1]!; return { name: s.monat, kurz: art === '6' ? k : k[0]!, teile: [{ wert: Math.min(s.ausgezahlt, s.verdient), farbe: gezahlt }, { wert: s.ausstehend, farbe: MARKE.orange }] }; }),
      titel: monate.map(monatName), details: staende.map((s) => [['Ausgezahlt', s.ausgezahlt, gezahlt], ['Ausstehend', s.ausstehend, MARKE.orange]] as [string, number, string][]),
    };
  }, [art, p, heute, jahr, f.matt, gezahlt]);
  const i = wahl ?? (art === 'jahre' ? teile(heute).monat - 1 : werte.length - 1);
  return (
    <Karte style={{ gap: 14 }}>
      <Segment klein wert={art} onWahl={(w) => { setze(w); waehle(null); }} werte={[{ wert: '6', name: '6 Monate' }, { wert: '12', name: '12 Monate' }, { wert: 'jahre', name: 'Jahresvergleich' }]} />
      <Reihe style={{ justifyContent: 'space-between' }}>
        <T s="fett" zeilen={1}>{titel[i]}</T>
        <Reihe style={{ gap: 14 }}>{details[i]?.map(([n, w, c]) => <Reihe key={n} style={{ gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: c }} /><View><T g="winzig" ton="leise">{n}</T><T g="klein" s="fett">{betrag(w)}</T></View></Reihe>)}</Reihe>
      </Reihe>
      {abschluesse.length ? <Saeulendiagramm key={art} werte={werte} breite={m.inhalt - 32} wahl={i} onWahl={waehle} gruppiert={art === 'jahre'} verborgen={verborgen} name={`Provision ${art === 'jahre' ? 'im Jahresvergleich' : `der letzten ${art} Monate`}`} /> : <T ton="leise" mitte style={{ paddingVertical: 40 }}>Der Verlauf beginnt mit deinem ersten Abschluss.</T>}
    </Karte>
  );
}

export default function Provision() {
  const f = useFarben(), router = useRouter(), p = useProvision(), betrag = useBetrag(), heute = useHeute();
  const { provision: modell, verborgen } = useStore((s) => s.einstellungen), setze = useStore((s) => s.setze), naechste = naechsteStufe(p.jahr.umsatz, modell);
  const teil = p.jahr.verdient ? p.jahr.ausgezahlt / p.jahr.verdient : 0;
  return (
    <Ansicht kopf={<Titelzeile titel="Provision" rechts={<><Rund Icon={verborgen ? EyeOff : Eye} name={verborgen ? 'Beträge zeigen' : 'Beträge ausblenden'} onPress={() => setze({ verborgen: !verborgen })} /><Rund Icon={Calculator} name="Provisionsrechner" onPress={() => router.push('/neu/rechner')} /></>} />}>
      <Hauptkarte />
      <Karte style={{ gap: 12 }}>
        <Reihe style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}><View><T g="klein" ton="leise">Jahresprovision {teile(heute).jahr}</T><T g="titel" s="stark">{betrag(p.jahr.verdient)}</T></View><T g="klein" ton="leise">{betrag(p.jahr.umsatz, euroKurz)} Umsatz</T></Reihe>
        <Balken anteil={teil} farbe={f.petrol} name="Ausgezahlter Anteil" />
        <Reihe style={{ justifyContent: 'space-between' }}>
          <View><T g="klein" ton="leise">Ausgezahlt</T><T s="fett" ton="petrol">{betrag(p.jahr.ausgezahlt)}</T></View>
          <View style={{ alignItems: 'flex-end' }}><T g="klein" ton="leise">Ausstehend</T><T s="fett" ton="akzentText">{betrag(p.jahr.ausstehend)}</T></View>
        </Reihe>
        <Trenner />
        <Druck onPress={() => router.push('/neu/auszahlung')} rolle="link" style={{ minHeight: 28, justifyContent: 'center' }}><Reihe><Banknote size={17} color={f.akzentText} /><T g="klein" s="fett" ton="akzentText">Auszahlung erfassen</T></Reihe></Druck>
      </Karte>
      <Karte onPress={() => router.push('/einstellungen/provision')} name="Provisionsmodell" style={{ gap: 10 }}>
        <Reihe style={{ justifyContent: 'space-between' }}><Reihe><Percent size={17} color={f.akzentText} /><T s="fett">{naechste ? `Nächste Stufe: ${satz(naechste.ziel.satz)}` : `Höchste Stufe: ${satz(satzBei(p.jahr.umsatz, modell))}`}</T></Reihe>{naechste && <T g="klein" ton="leise">ab {euroKurz(naechste.ziel.ab)}</T>}</Reihe>
        <Balken anteil={naechste ? naechste.anteil : 1} name="Fortschritt zur nächsten Provisionsstufe" />
        <T g="klein" ton="leise">{naechste ? `Noch ${betrag(naechste.fehlt)} Jahresumsatz. ` : ''}{modell.modus === 'progressiv' ? 'Der höhere Satz gilt nur für den Umsatz darüber.' : 'Der Satz gilt rückwirkend für das ganze Jahr.'}</T>
      </Karte>
      <Abschnitt titel="Prognose" mehr="Offene Angebote" onMehr={() => router.push('/angebote')}>
        <Karte style={{ paddingVertical: 4 }}>
          <Zeile Icon={Hourglass} farbe="#8E9BFF" titel="Erwartet" unter="Nach Abschlusschance gewichtet" rechts={<T s="fett">{betrag(p.prognose.erwartet)}</T>} />
          <Trenner />
          <Zeile Icon={Sparkle} farbe="#8E9BFF" titel="Potenzial" unter="Wenn alle Angebote gewonnen werden" rechts={<T s="fett">{betrag(p.prognose.potenzial)}</T>} />
        </Karte>
        <T g="klein" ton="leise" style={{ paddingHorizontal: 4 }}>Noch nicht verdient, daher in keiner Summe oben enthalten.</T>
      </Abschnitt>
      <Abschnitt titel="Entwicklung"><Verlauf /></Abschnitt>
    </Ansicht>
  );
}
