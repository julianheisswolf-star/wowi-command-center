import { useState } from 'react';
import { monatName } from '@/domain/format';
import { monatPlus, tagVon } from '@/domain/zeit';
import { haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { useHeute, useProvision } from '@/store/abgeleitet';
import { Chip, Knopf, T, Umbruch, useBetrag, Zahlfeld } from '@/ui/basis';
import { Seite, useZurueck } from '@/ui/seite';

export default function AuszahlungErfassen() {
  const zurueck = useZurueck(), heute = useHeute(), p = useProvision(), betrag = useBetrag(), neu = useStore((s) => s.neueAuszahlung), melde = useOberflaeche((s) => s.melde);
  const monate = [0, -1, -2, -3].map((n) => monatPlus(heute, n)), [monat, setzeMonat] = useState(() => monate.find((m) => p.jeMonat(m).ausstehend > 0) ?? monate[0]!), offen = p.jeMonat(monat).ausstehend, [wert, setze] = useState<number | null>(offen || null);
  return (
    <Seite blatt titel="Auszahlung" fuss={<Knopf titel="Speichern" aus={!wert} onPress={() => { neu({ monat, betrag: wert!, tag: tagVon(new Date()) }); haptik.erfolg(); melde('Auszahlung gespeichert'); zurueck(); }} />}>
      <T g="klein" s="mittel" ton="leise">Provision für</T>
      <Umbruch>{monate.map((m) => <Chip key={m} titel={monatName(m)} an={m === monat} onPress={() => { setzeMonat(m); setze(p.jeMonat(m).ausstehend || null); }} />)}</Umbruch>
      <Zahlfeld key={monat} titel="Ausgezahlter Betrag" einheit="€" wert={wert} onWert={setze} stellen={2} />
      <T g="klein" ton="leise">Für {monatName(monat)} {offen ? `stehen ${betrag(offen)} aus.` : 'steht nichts aus.'}</T>
    </Seite>
  );
}
