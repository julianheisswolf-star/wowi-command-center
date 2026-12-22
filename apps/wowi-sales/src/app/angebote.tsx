import { useRouter } from 'expo-router';
import { FileText, Plus, TriangleAlert, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { gefaehrdet } from '@/domain/briefing';
import { datum, datumKurz, prozent } from '@/domain/format';
import { provisionFuer } from '@/domain/provision';
import { frage, haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { useHeute, useProvision } from '@/store/abgeleitet';
import { Balken, Karte, Knopf, Leer, Reihe, Rund, Segment, T, Trenner, useBetrag, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

export default function Angebote() {
  const f = useFarben(), router = useRouter(), heute = useHeute(), betrag = useBetrag(), jahr = useProvision().jahr.umsatz, { angebote, abschluesse } = useStore((s) => s.daten), modell = useStore((s) => s.einstellungen.provision), { angebotVerloren, kontaktiert, loescheAbschluss } = useStore(), melde = useOberflaeche((s) => s.melde);
  const [art, setze] = useState<'offen' | 'gewonnen'>('offen'), [auf, klappe] = useState<string | null>(null), gefahr = new Map(gefaehrdet(angebote, heute).map((g) => [g.angebot.id, g.grund])), offen = [...angebote].sort((a, b) => Number(gefahr.has(b.id)) - Number(gefahr.has(a.id)) || b.umsatz * b.chance - a.umsatz * a.chance);
  return (
    <Seite titel="Aufträge" rechts={<Rund Icon={Plus} name={art === 'offen' ? 'Neues Angebot' : 'Abschluss erfassen'} onPress={() => router.push(art === 'offen' ? '/neu/angebot' : '/neu/abschluss')} />}>
      <Segment wert={art} onWahl={setze} werte={[{ wert: 'offen', name: `Offen (${angebote.length})` }, { wert: 'gewonnen', name: 'Gewonnen' }]} />
      {art === 'offen' ? (offen.length ? offen.map((a) => (
        <Karte key={a.id} onPress={() => klappe(auf === a.id ? null : a.id)} name={a.firma} style={{ gap: 10 }}>
          <Reihe style={{ justifyContent: 'space-between' }}><T s="stark" zeilen={1} style={{ flex: 1 }}>{a.firma}</T><T s="stark">{betrag(a.umsatz)}</T></Reihe>
          <Reihe><View style={{ flex: 1 }}><Balken anteil={a.chance} name="Abschlusschance" hoehe={5} /></View><T g="klein" s="fett">{prozent(a.chance)}</T></Reihe>
          <Reihe style={{ justifyContent: 'space-between' }}><T g="klein" ton="leise">{a.entscheidungBis ? `Entscheidung ${datumKurz(a.entscheidungBis)}` : 'Ohne Termin'}</T><T g="klein" ton="leise">{betrag(provisionFuer(jahr, a.umsatz, modell))} Provision</T></Reihe>
          {gefahr.has(a.id) && <Reihe><TriangleAlert size={16} color={f.schlecht} /><T g="klein" s="fett" ton="schlecht" style={{ flex: 1 }}>Gefährdet: {gefahr.get(a.id)}</T></Reihe>}
          {auf === a.id && a.quelle !== 'hubspot' && <View style={{ gap: 8 }}><Trenner /><Knopf klein titel="Gewonnen" Icon={Trophy} onPress={() => router.push({ pathname: '/neu/abschluss', params: { angebot: a.id } })} /><Reihe><Knopf klein art="leise" titel="Heute kontaktiert" style={{ flex: 1 }} onPress={() => { haptik.erfolg(); kontaktiert(a.id); melde('Kontakt vermerkt'); klappe(null); }} /><Knopf klein art="gefahr" titel="Verloren" style={{ flex: 1 }} onPress={() => frage('Angebot verloren?', `${a.firma} zählt dann als verlorener Auftrag.`, 'Verloren', () => angebotVerloren(a.id), true)} /></Reihe></View>}
        </Karte>
      )) : <Leer Icon={FileText} titel="Keine offenen Angebote" text="Offene Angebote ergeben deine Prognose." knopf="Angebot anlegen" onPress={() => router.push('/neu/angebot')} />)
        : abschluesse.length ? <Karte style={{ paddingVertical: 4 }}>{[...abschluesse].sort((a, b) => b.tag.localeCompare(a.tag)).slice(0, 60).map((a, i) => <View key={a.id}>{i > 0 && <Trenner />}<Zeile Icon={Trophy} titel={a.firma} unter={`${datum(a.tag)} · ${a.sparte}`} rechts={<T s="fett">{betrag(a.umsatz)}</T>} onPress={a.quelle === 'hubspot' ? undefined : () => frage('Abschluss löschen?', `${a.firma} fehlt danach in Umsatz und Provision.`, 'Löschen', () => loescheAbschluss(a.id), true)} /></View>)}</Karte> : <Leer Icon={Trophy} titel="Noch kein Abschluss" text="Der erste bringt dir deine erste Auszeichnung." knopf="Abschluss erfassen" onPress={() => router.push('/neu/abschluss')} />}
    </Seite>
  );
}
