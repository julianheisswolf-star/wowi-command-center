import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { Terminart } from '@/domain/typen';
import { tagVon, uhrzeit, vonBerlin, type Tag } from '@/domain/zeit';
import { abgleichen } from '@/services/abgleich';
import { frage, haptik, sage } from '@/services/geraet';
import * as iphone from '@/services/iphoneKalender';
import { useOberflaeche, useStore } from '@/store';
import { Chip, Eingabe, Knopf, Umbruch, Zahlfeld, Zeile } from '@/ui/basis';
import { TERMINART } from '@/ui/bausteine';
import { Seite, useZurueck } from '@/ui/seite';
import { TERMINFARBE } from '@/ui/thema';
import { Zeitwahl } from '@/ui/zeitwahl';

const ARTEN: Terminart[] = ['kunde', 'aussen', 'rueckruf', 'wiedervorlage', 'erinnerung', 'geburtstag'];
const DAUER = [15, 30, 45, 60, 90, 120];
/** Nächste volle Viertelstunde, damit der häufigste Fall ohne Zeitwahl passt. */
const gleich = () => uhrzeit(new Date(Math.ceil((Date.now() + 5 * 60_000) / 900_000) * 900_000));

export default function NeuerTermin() {
  const p = useLocalSearchParams<{ art?: Terminart; tag?: Tag; firma?: string }>(), zurueck = useZurueck();
  const { neuerTermin, einstellungen } = useStore(), melde = useOberflaeche((s) => s.melde);
  const [art, setzeArt] = useState<Terminart>(p.art && ARTEN.includes(p.art) ? p.art : 'kunde'), rueckruf = art === 'rueckruf';
  const [firma, setzeFirma] = useState(p.firma ?? ''), [titel, setzeTitel] = useState(''), [person, setzePerson] = useState(''), [ort, setzeOrt] = useState(''), [telefon, setzeTelefon] = useState('');
  const [tag, setzeTag] = useState<Tag>(p.tag ?? tagVon(new Date())), [zeit, setzeZeit] = useState(gleich), [dauer, setzeDauer] = useState(p.art === 'rueckruf' ? 15 : 60), [fahrt, setzeFahrt] = useState<number | null>(30);
  const [ziele, setzeZiele] = useState<iphone.KalenderInfo[]>([]);
  useEffect(() => { if (Platform.OS !== 'web' && einstellungen.iphoneKalender.length) iphone.kalender().then((k) => setzeZiele(k.filter((x) => x.schreibbar && einstellungen.iphoneKalender.includes(x.id)))).catch(() => undefined); }, [einstellungen.iphoneKalender]);
  const ganztag = art === 'geburtstag', gueltig = !!(firma.trim() || titel.trim());
  const daten = () => {
    const start = ganztag ? vonBerlin(tag) : vonBerlin(tag, zeit), t = (s: string) => s.trim() || undefined;
    return { art, titel: t(titel) ?? (rueckruf ? 'Rückruf' : TERMINART[art].name), firma: t(firma), person: t(person), start: start.toISOString(), ende: new Date(start.getTime() + (ganztag ? 86_340_000 : dauer * 60_000)).toISOString(), ganztag: ganztag || undefined, ort: t(ort), telefon: t(telefon), fahrzeitMin: art === 'aussen' ? (fahrt ?? undefined) : undefined };
  };
  const fertig = (text: string) => { haptik.erfolg(); melde(text); zurueck(); };
  const extern = (k: iphone.KalenderInfo) => frage('In den Kalender eintragen?', `Der Termin wird in „${k.titel}“ (${k.konto}) geschrieben und ist dort für andere sichtbar, falls der Kalender geteilt ist.`, 'Eintragen', () => {
    iphone.schreibe(k.id, daten()).then(() => { void abgleichen(); fertig('Im Kalender eingetragen'); }, () => sage('Nicht gespeichert', 'Der Kalender hat den Termin abgelehnt. Er ist noch hier im Formular.'));
  });
  return (
    <Seite blatt titel={rueckruf ? 'Rückruf' : 'Neuer Termin'} fuss={<Knopf titel="Speichern" aus={!gueltig} onPress={() => { neuerTermin(daten()); fertig(rueckruf ? 'Rückruf geplant' : 'Termin gespeichert'); }} />}>
      <Umbruch>{ARTEN.map((a) => <Chip key={a} titel={TERMINART[a].name} Icon={TERMINART[a].Icon} farbe={TERMINFARBE[a]} an={a === art} onPress={() => { setzeArt(a); if (a === 'rueckruf') setzeDauer(15); }} />)}</Umbruch>
      <Eingabe titel={ganztag ? 'Name' : 'Unternehmen'} value={firma} onChangeText={setzeFirma} autoFocus={!p.firma} autoCapitalize="words" returnKeyType="done" />
      <Zeitwahl titel="Wann" tag={tag} zeit={zeit} onTag={setzeTag} onZeit={ganztag ? undefined : setzeZeit} />
      {!ganztag && <Umbruch>{DAUER.map((d) => <Chip key={d} titel={d < 60 ? `${d} Min.` : `${String(d / 60).replace('.', ',')} Std.`} an={d === dauer} onPress={() => setzeDauer(d)} />)}</Umbruch>}
      {!ganztag && <Eingabe titel="Ansprechpartner" value={person} onChangeText={setzePerson} autoCapitalize="words" />}
      {rueckruf && <Eingabe titel="Telefon" value={telefon} onChangeText={setzeTelefon} keyboardType="phone-pad" />}
      {(art === 'aussen' || art === 'kunde') && <Eingabe titel="Adresse" value={ort} onChangeText={setzeOrt} placeholder="Straße, Ort" />}
      {art === 'aussen' && <Zahlfeld titel="Fahrzeit" einheit="Min." wert={fahrt} onWert={setzeFahrt} max={600} />}
      {!ganztag && <Eingabe titel="Thema" value={titel} onChangeText={setzeTitel} />}
      {ziele.map((k) => <Zeile key={k.id} titel={`Stattdessen in „${k.titel}“ eintragen`} unter={k.konto} onPress={() => (gueltig ? extern(k) : sage('Es fehlt noch etwas', 'Bitte ein Unternehmen oder Thema eintragen.'))} />)}
    </Seite>
  );
}
