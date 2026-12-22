import { useState } from 'react';
import { plusTage, tagVon } from '@/domain/zeit';
import { haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { Chip, Eingabe, Knopf, T, Umbruch, Zahlfeld } from '@/ui/basis';
import { Seite, useZurueck } from '@/ui/seite';
import { Zeitwahl } from '@/ui/zeitwahl';

export default function NeuesAngebot() {
  const zurueck = useZurueck(), neu = useStore((s) => s.neuesAngebot), melde = useOberflaeche((s) => s.melde), heute = tagVon(new Date());
  const [firma, setzeFirma] = useState(''), [umsatz, setzeUmsatz] = useState<number | null>(null), [chance, setzeChance] = useState(0.5), [bis, setzeBis] = useState(plusTage(heute, 14));
  return (
    <Seite blatt titel="Neues Angebot" fuss={<Knopf titel="Speichern" aus={!firma.trim() || !umsatz} onPress={() => { neu({ firma: firma.trim(), umsatz: umsatz!, chance, erstellt: heute, letzterKontakt: heute, entscheidungBis: bis }); haptik.erfolg(); melde('Angebot gespeichert'); zurueck(); }} />}>
      <Eingabe titel="Unternehmen" value={firma} onChangeText={setzeFirma} autoFocus autoCapitalize="words" />
      <Zahlfeld titel="Provisionsfähiger Umsatz" einheit="€" wert={umsatz} onWert={setzeUmsatz} stellen={2} max={100_000_000} />
      <T g="klein" s="mittel" ton="leise">Abschlusschance</T>
      <Umbruch>{[0.1, 0.25, 0.5, 0.75, 0.9].map((c) => <Chip key={c} titel={`${c * 100} %`} an={c === chance} onPress={() => setzeChance(c)} />)}</Umbruch>
      <Zeitwahl titel="Entscheidung bis" tag={bis} onTag={setzeBis} />
    </Seite>
  );
}
