import { useState } from 'react';
import { View } from 'react-native';
import { euro } from '@/domain/format';
import { rechne, satzBei } from '@/domain/provision';
import { useStore } from '@/store';
import { useProvision } from '@/store/abgeleitet';
import { Chip, Karte, Reihe, Segment, T, Trenner, Umbruch, Zahlfeld } from '@/ui/basis';
import { Seite } from '@/ui/seite';

export default function Rechner() {
  const jahr = useProvision().jahr.umsatz, modell = useStore((s) => s.einstellungen.provision);
  const [strom, setzeStrom] = useState<number | null>(500_000), [gas, setzeGas] = useState<number | null>(0), [cent, setzeCent] = useState<number | null>(1), [satz, setzeSatz] = useState<number | null>(satzBei(jahr, modell)), [jahre, setzeJahre] = useState(3), [basis, setzeBasis] = useState<'jahr' | 'vertrag'>('jahr');
  const e = rechne({ stromKwh: strom ?? 0, gasKwh: gas ?? 0, centProKwh: cent ?? 0, satz: satz ?? 0, laufzeitJahre: jahre, basis });
  return (
    <Seite blatt titel="Provisionsrechner">
      <Karte style={{ gap: 10 }}>
        <View><T g="klein" ton="leise">Voraussichtliche Provision</T><T g="riese" s="stark" ton="akzentText" passend>{euro(e.provision, 2)}</T></View>
        <Trenner />
        <Reihe style={{ justifyContent: 'space-between' }}><View><T g="klein" ton="leise">Jahresumsatz</T><T s="fett">{euro(e.jahresumsatz)}</T></View><View style={{ alignItems: 'flex-end' }}><T g="klein" ton="leise">Gesamtvertragswert</T><T s="fett">{euro(e.vertragswert)}</T></View></Reihe>
      </Karte>
      <Reihe style={{ gap: 12, alignItems: 'flex-start' }}><Zahlfeld style={{ flex: 1 }} titel="Strom" einheit="kWh" wert={strom} onWert={setzeStrom} /><Zahlfeld style={{ flex: 1 }} titel="Gas" einheit="kWh" wert={gas} onWert={setzeGas} /></Reihe>
      <Reihe style={{ gap: 12, alignItems: 'flex-start' }}><Zahlfeld style={{ flex: 1 }} titel="Marge" einheit="ct/kWh" wert={cent} onWert={setzeCent} stellen={3} max={100} /><Zahlfeld style={{ flex: 1 }} titel="Provisionssatz" einheit="%" wert={satz} onWert={setzeSatz} stellen={2} max={100} /></Reihe>
      <View style={{ gap: 8 }}><T g="klein" s="mittel" ton="leise">Laufzeit</T><Umbruch>{[1, 2, 3, 4, 5].map((j) => <Chip key={j} titel={j === 1 ? '1 Jahr' : `${j} Jahre`} an={j === jahre} onPress={() => setzeJahre(j)} />)}</Umbruch></View>
      <View style={{ gap: 8 }}><T g="klein" s="mittel" ton="leise">Provision auf</T><Segment wert={basis} onWahl={setzeBasis} werte={[{ wert: 'jahr', name: 'Jahresumsatz' }, { wert: 'vertrag', name: 'Ganze Laufzeit' }]} /></View>
    </Seite>
  );
}
