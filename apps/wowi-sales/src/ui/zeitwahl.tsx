import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';
import { datumKurz } from '@/domain/format';
import { tagVon, uhrzeit, vonBerlin, type Tag } from '@/domain/zeit';
import { Druck, Reihe, T } from './basis';
import { MARKE, RADIUS, useFarben } from './thema';

/** Native Datums- und Zeitwahl, immer in deutscher Zeit. */
export function Zeitwahl({ titel, tag, zeit, onTag, onZeit }: { titel: string; tag?: Tag; zeit?: string; onTag?: (t: Tag) => void; onZeit?: (z: string) => void }) {
  const f = useFarben(), wert = vonBerlin(tag ?? tagVon(new Date()), zeit ?? '12:00');
  const feld = (modus: 'date' | 'time', setze: (d: Date) => void) => Platform.OS === 'ios'
    ? <DateTimePicker key={modus} mode={modus} value={wert} display="compact" locale="de-DE" timeZoneName="Europe/Berlin" minuteInterval={modus === 'time' ? 5 : undefined} themeVariant={f.hell ? 'light' : 'dark'} accentColor={MARKE.orange} onChange={(_, d) => { if (d) setze(d); }} />
    : <Druck key={modus} name={`${titel} ${modus}`} onPress={() => DateTimePickerAndroid.open({ mode: modus, value: wert, is24Hour: true, onChange: (_, d) => { if (d) setze(d); } })} style={{ paddingHorizontal: 12, height: 40, justifyContent: 'center', borderRadius: 10, backgroundColor: f.spur }}><T s="mittel">{modus === 'date' ? datumKurz(tag!) : zeit}</T></Druck>;
  return (
    <Reihe style={{ minHeight: 52, justifyContent: 'space-between', backgroundColor: f.erhoben, borderRadius: RADIUS.mittel, paddingHorizontal: 14 }}>
      <T s="mittel" ton="leise">{titel}</T>
      <Reihe>{onTag && feld('date', (d) => onTag(tagVon(d)))}{onZeit && feld('time', (d) => onZeit(uhrzeit(d)))}</Reihe>
    </Reihe>
  );
}
