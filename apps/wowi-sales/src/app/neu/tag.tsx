import { Minus, Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { LEER, type Tageswerte } from '@/domain/typen';
import { useStore } from '@/store';
import { useHeute } from '@/store/abgeleitet';
import { Balken, Karte, Reihe, Rund, T, Trenner } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

const FELDER: { k: keyof Tageswerte; name: string; ziel?: 'tagUnternehmen' | 'tagEntscheider' | 'tagTermine' }[] = [
  { k: 'unternehmen', name: 'Unternehmen kontaktiert', ziel: 'tagUnternehmen' }, { k: 'entscheider', name: 'Entscheider erreicht', ziel: 'tagEntscheider' }, { k: 'vereinbart', name: 'Termine vereinbart', ziel: 'tagTermine' },
  { k: 'anrufe', name: 'Anrufe' }, { k: 'durchgefuehrt', name: 'Termine durchgeführt' }, { k: 'angebote', name: 'Angebote erstellt' }, { k: 'verloren', name: 'Verlorene Aufträge' },
];
export default function Tagesfortschritt() {
  const f = useFarben(), heute = useHeute(), t = useStore((s) => s.daten.tagebuch[heute]) ?? LEER, ziele = useStore((s) => s.einstellungen.ziele), zaehle = useStore((s) => s.zaehle);
  const block = (felder: typeof FELDER) => <Karte style={{ paddingVertical: 6 }}>{felder.map(({ k, name, ziel }, i) => <View key={k}>{i > 0 && <Trenner />}
    <Reihe style={{ minHeight: 68, gap: 12 }}>
      <View style={{ flex: 1, gap: 7 }}><T s="mittel" zeilen={1}>{name}</T>{ziel && <><Balken hoehe={6} anteil={t[k] / Math.max(1, ziele[ziel])} name={name} farbe={t[k] >= ziele[ziel] ? f.gut : undefined} /><T g="klein" ton="leise">{t[k] >= ziele[ziel] ? 'Tagesziel erreicht' : `Ziel ${ziele[ziel]}`}</T></>}</View>
      <Rund Icon={Minus} name={`${name} verringern`} onPress={() => zaehle(k, -1)} /><T g="titel" s="stark" mitte style={{ minWidth: 44 }}>{t[k]}</T><Rund Icon={Plus} farbe={f.akzentText} name={`${name} erhöhen`} onPress={() => zaehle(k, 1)} />
    </Reihe></View>)}</Karte>;
  return <Seite blatt titel="Tagesfortschritt">{block(FELDER.slice(0, 3))}{block(FELDER.slice(3))}<T g="klein" ton="leise" mitte>Dokumentierte Gespräche zählen hier automatisch mit.</T></Seite>;
}
