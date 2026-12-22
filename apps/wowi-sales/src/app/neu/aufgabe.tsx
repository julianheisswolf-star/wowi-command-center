import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import type { Prio } from '@/domain/typen';
import { plusTage, tagVon } from '@/domain/zeit';
import { haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { Chip, Eingabe, Knopf, Segment, Umbruch } from '@/ui/basis';
import { Seite, useZurueck } from '@/ui/seite';
import { Zeitwahl } from '@/ui/zeitwahl';

export default function NeueAufgabe() {
  const p = useLocalSearchParams<{ firma?: string }>(), zurueck = useZurueck(), neu = useStore((s) => s.neueAufgabe), melde = useOberflaeche((s) => s.melde), heute = tagVon(new Date());
  const [titel, setzeTitel] = useState(''), [firma, setzeFirma] = useState(p.firma ?? ''), [prio, setzePrio] = useState<Prio>('mittel'), [tag, setzeTag] = useState(heute);
  const speichern = () => { if (!titel.trim()) return; neu({ titel: titel.trim(), firma: firma.trim() || undefined, prio, faellig: tag }); haptik.erfolg(); melde('Aufgabe gespeichert'); zurueck(); };
  return (
    <Seite blatt titel="Neue Aufgabe" fuss={<Knopf titel="Speichern" aus={!titel.trim()} onPress={speichern} />}>
      <Eingabe titel="Was ist zu tun?" value={titel} onChangeText={setzeTitel} autoFocus returnKeyType="done" onSubmitEditing={speichern} />
      <Segment wert={prio} onWahl={setzePrio} werte={[{ wert: 'hoch', name: 'Hoch' }, { wert: 'mittel', name: 'Mittel' }, { wert: 'niedrig', name: 'Niedrig' }]} />
      <Umbruch>{([['Heute', 0], ['Morgen', 1], ['In einer Woche', 7]] as const).map(([n, d]) => <Chip key={n} titel={n} an={tag === plusTage(heute, d)} onPress={() => setzeTag(plusTage(heute, d))} />)}</Umbruch>
      <Zeitwahl titel="Fällig" tag={tag} onTag={setzeTag} />
      <Eingabe titel="Unternehmen" value={firma} onChangeText={setzeFirma} autoCapitalize="words" />
    </Seite>
  );
}
