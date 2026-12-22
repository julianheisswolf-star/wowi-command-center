import { Plus, Trash2, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { euro, euroKurz, satz } from '@/domain/format';
import { MODELL_AUFTRAG, MODELL_DREI_STUFEN, provisionAuf, pruefeModell, type Provisionsmodell, type Stufe } from '@/domain/provision';
import { useOberflaeche, useStore } from '@/store';
import { Abschnitt, Karte, Knopf, Reihe, Rund, Segment, T, Trenner, Zahlfeld, Zeile } from '@/ui/basis';
import { Seite, useZurueck } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

const PROBEN = [500_000, 1_000_000, 1_500_000, 1_600_000, 2_000_000];
export default function ProvisionsmodellSeite() {
  const f = useFarben(), gespeichert = useStore((s) => s.einstellungen.provision), setze = useStore((s) => s.setze), melde = useOberflaeche((s) => s.melde), zurueck = useZurueck();
  const [m, aendere] = useState<Provisionsmodell>(gespeichert), [stand, neu] = useState(0), [leer, setzeLeer] = useState<Set<string>>(new Set());
  const vorlage = (v: Provisionsmodell) => { aendere(v); setzeLeer(new Set()); neu((n) => n + 1); };
  const stufe = (i: number, k: keyof Stufe, n: number | null) => { setzeLeer((l) => { const x = new Set(l); if (n === null) x.add(`${i}${k}`); else x.delete(`${i}${k}`); return x; }); if (n !== null) aendere((x) => ({ ...x, stufen: x.stufen.map((s, j) => (j === i ? { ...s, [k]: n } : s)) })); };
  const fehler = leer.size ? 'Bitte alle Felder ausfüllen.' : pruefeModell(m);
  return (
    <Seite titel="Provisionsmodell" fuss={<Knopf titel="Übernehmen" aus={!!fehler} onPress={() => { setze({ provision: { ...m, stufen: [...m.stufen].sort((a, b) => a.ab - b.ab) } }); melde('Provisionsmodell übernommen'); zurueck(); }} />}>
      <Karte style={{ gap: 8 }}><Reihe><TriangleAlert size={18} color={f.akzentText} /><T s="stark">Vorläufige Annahme</T></Reihe><T g="klein" ton="leise">Ob der höhere Satz nur für den Umsatz darüber oder rückwirkend fürs ganze Jahr gilt, steht in deiner Provisionsvereinbarung. Bitte dort prüfen, bevor du mit den Zahlen planst.</T></Karte>
      <Segment wert={m.modus} onWahl={(modus) => aendere({ ...m, modus })} werte={[{ wert: 'progressiv', name: 'Nur darüber' }, { wert: 'rueckwirkend', name: 'Rückwirkend' }]} />
      <Karte key={stand} style={{ gap: 14 }}>{m.stufen.map((s, i) => <Reihe key={i} style={{ gap: 10, alignItems: 'flex-end' }}>{i === 0 ? <View style={{ flex: 1.5, minHeight: 50, justifyContent: 'center' }}><T s="mittel">Ab dem ersten Euro</T></View> : <Zahlfeld style={{ flex: 1.5 }} titel="Ab Jahresumsatz" einheit="€" wert={s.ab} min={1} onWert={(n) => stufe(i, 'ab', n)} />}<Zahlfeld style={{ flex: 1 }} titel="Satz" einheit="%" wert={s.satz} stellen={2} max={100} onWert={(n) => stufe(i, 'satz', n)} />{i > 0 && <View style={{ height: 50, justifyContent: 'center' }}><Rund Icon={Trash2} name={`Stufe ${i + 1} entfernen`} onPress={() => vorlage({ ...m, stufen: m.stufen.filter((_, j) => j !== i) })} /></View>}</Reihe>)}
        {m.stufen.length < 6 && <Knopf klein art="leise" Icon={Plus} titel="Stufe hinzufügen" onPress={() => { const l = m.stufen.at(-1)!; vorlage({ ...m, stufen: [...m.stufen, { ab: l.ab + 500_000, satz: l.satz + 1 }] }); }} />}
        {fehler && <T g="klein" ton="schlecht">{fehler}</T>}
      </Karte>
      <Abschnitt titel="Vorlagen"><Karte style={{ paddingVertical: 4 }}><Zeile titel="6 % und 8 %, nur darüber" unter="Aus deinem App-Auftrag, ab 1,5 Mio. €" onPress={() => vorlage(MODELL_AUFTRAG)} /><Trenner /><Zeile titel="6, 7 und 8 %, rückwirkend" unter="Deine Angabe vom 15.12., ab 1,0 und 1,5 Mio. €" onPress={() => vorlage(MODELL_DREI_STUFEN)} /></Karte></Abschnitt>
      {!fehler && <Abschnitt titel="So wirkt es"><Karte style={{ gap: 10 }}>{PROBEN.map((u) => <Reihe key={u} style={{ justifyContent: 'space-between' }}><T ton="leise" g="klein">{euroKurz(u)} Umsatz</T><T s="fett">{euro(provisionAuf(u, m))} <T g="klein" ton="leise">({satz(Math.round((provisionAuf(u, m) / u) * 1000) / 10)})</T></T></Reihe>)}</Karte></Abschnitt>}
    </Seite>
  );
}
