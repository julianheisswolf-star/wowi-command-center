import { useRouter } from 'expo-router';
import { ListChecks, Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { priorisiert } from '@/domain/briefing';
import type { Aufgabe } from '@/domain/typen';
import { frage } from '@/services/geraet';
import { useStore } from '@/store';
import { useAufgaben, useHeute } from '@/store/abgeleitet';
import { Abschnitt, Karte, Leer, Rund, Trenner } from '@/ui/basis';
import { AufgabenZeile } from '@/ui/bausteine';
import { Seite } from '@/ui/seite';

export default function Aufgaben() {
  const alle = useAufgaben(), heute = useHeute(), router = useRouter(), loesche = useStore((s) => s.loescheAufgabe);
  const gruppen: [string, Aufgabe[]][] = [['Heute', priorisiert(alle, heute)], ['Demnächst', alle.filter((a) => !a.erledigtAm && a.faellig > heute).sort((a, b) => a.faellig.localeCompare(b.faellig))], ['Erledigt', alle.filter((a) => a.erledigtAm).sort((a, b) => b.erledigtAm!.localeCompare(a.erledigtAm!)).slice(0, 20)]];
  return (
    <Seite titel="Aufgaben" rechts={<Rund Icon={Plus} name="Neue Aufgabe" onPress={() => router.push('/neu/aufgabe')} />}>
      {!alle.length && <Leer Icon={ListChecks} titel="Keine Aufgaben" text="Lege an, was du nicht vergessen willst." knopf="Aufgabe anlegen" onPress={() => router.push('/neu/aufgabe')} />}
      {gruppen.map(([titel, liste]) => liste.length > 0 && <Abschnitt key={titel} titel={titel}><Karte style={{ paddingVertical: 4 }}>{liste.map((a, i) => <View key={a.id}>{i > 0 && <Trenner />}<AufgabenZeile a={a} heute={heute} onPress={a.erledigtAm ? () => frage('Aufgabe löschen?', a.titel, 'Löschen', () => loesche(a.id), true) : undefined} /></View>)}</Karte></Abschnitt>)}
    </Seite>
  );
}
