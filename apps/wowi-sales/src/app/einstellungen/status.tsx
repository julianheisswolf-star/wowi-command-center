import { useState } from 'react';
import { View } from 'react-native';
import { STATUS } from '@/domain/status';
import { useStore } from '@/store';
import { Eingabe, Karte, Knopf, Reihe, T, Zahlfeld } from '@/ui/basis';
import { Seite } from '@/ui/seite';

export default function StatusSeite() {
  const stufen = useStore((s) => s.einstellungen.status), setze = useStore((s) => s.setze), [stand, neu] = useState(0);
  const aendere = (i: number, x: Partial<(typeof stufen)[number]>) => setze({ status: useStore.getState().einstellungen.status.map((s, j) => (j === i ? { ...s, ...x } : s)) });
  return (
    <Seite titel="Leistungsstatus">
      <T ton="leise">Der Status vergleicht deinen Umsatz mit dem Soll nach vergangenen Arbeitstagen. 100 % heißt: genau im Plan.</T>
      {stufen.map((s, i) => <Karte key={`${stand}-${i}`} style={{ gap: 12 }}><Reihe style={{ gap: 12, alignItems: 'flex-end' }}><View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: s.farbe + '33', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 25, lineHeight: 34 }}>{s.emoji}</T></View><Eingabe style={{ flex: 1 }} titel="Name" value={s.name} onChangeText={(name) => aendere(i, { name })} maxLength={24} />{i > 0 && <Zahlfeld style={{ width: 104 }} titel="Ab Tempo" einheit="%" wert={Math.round(s.ab * 100)} max={1000} onWert={(n) => { if (n !== null) aendere(i, { ab: n / 100 }); }} />}</Reihe><Eingabe titel="Text" value={s.text} onChangeText={(text) => aendere(i, { text })} maxLength={48} /></Karte>)}
      <Knopf art="leise" titel="Standard wiederherstellen" onPress={() => { setze({ status: STATUS }); neu((n) => n + 1); }} />
    </Seite>
  );
}
