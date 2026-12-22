import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { provisionFuer } from '@/domain/provision';
import type { Abschluss } from '@/domain/typen';
import { spanne, tagVon } from '@/domain/zeit';
import { umsatzIn } from '@/domain/kennzahlen';
import { haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { Eingabe, Karte, Knopf, Reihe, Segment, T, useBetrag, Zahlfeld } from '@/ui/basis';
import { Seite, useZurueck } from '@/ui/seite';
import { Zeitwahl } from '@/ui/zeitwahl';

export default function AbschlussErfassen() {
  const p = useLocalSearchParams<{ angebot?: string }>(), zurueck = useZurueck(), betrag = useBetrag(), { daten, einstellungen, neuerAbschluss } = useStore(), melde = useOberflaeche((s) => s.melde);
  const angebot = daten.angebote.find((a) => a.id === p.angebot), [firma, setzeFirma] = useState(angebot?.firma ?? ''), [umsatz, setzeUmsatz] = useState<number | null>(angebot?.umsatz ?? null), [sparte, setzeSparte] = useState<Abschluss['sparte']>('Strom'), [tag, setzeTag] = useState(tagVon(new Date()));
  const gueltig = !!firma.trim() && !!umsatz, j = spanne('jahr', tag), provision = umsatz ? provisionFuer(umsatzIn(daten.abschluesse, j), umsatz, einstellungen.provision) : 0;
  return (
    <Seite blatt titel="Abschluss" fuss={<Knopf titel="Abschluss speichern" aus={!gueltig} onPress={() => { neuerAbschluss({ firma: firma.trim(), umsatz: umsatz!, sparte, tag }, angebot?.id); haptik.erfolg(); melde(`${betrag(provision)} Provision verdient`); zurueck(); }} />}>
      <Eingabe titel="Unternehmen" value={firma} onChangeText={setzeFirma} autoFocus={!angebot} autoCapitalize="words" />
      <Zahlfeld titel="Provisionsfähiger Umsatz" einheit="€" wert={umsatz} onWert={setzeUmsatz} stellen={2} max={100_000_000} />
      <Segment wert={sparte} onWahl={setzeSparte} werte={[{ wert: 'Strom', name: 'Strom' }, { wert: 'Gas', name: 'Gas' }, { wert: 'Strom + Gas', name: 'Beides' }]} />
      <Zeitwahl titel="Abschluss am" tag={tag} onTag={setzeTag} />
      <Karte><Reihe style={{ justifyContent: 'space-between' }}><T ton="leise">Deine Provision</T><T s="stark" g="titel" ton="akzentText">{betrag(provision)}</T></Reihe></Karte>
    </Seite>
  );
}
