import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarX, CarFront, CircleCheck, Clock, MapPin, MessageSquareText, Phone, RotateCcw, Trash2, UserRound, Video } from 'lucide-react-native';
import { View } from 'react-native';
import { datumLang } from '@/domain/format';
import { tagVon, uhrzeit } from '@/domain/zeit';
import { frage, haptik, links } from '@/services/geraet';
import { useStore } from '@/store';
import { useTermine } from '@/store/abgeleitet';
import { Karte, Knopf, Leer, Reihe, T, Trenner, Zeile } from '@/ui/basis';
import { abfahrt, TERMINART, zeitspanne } from '@/ui/bausteine';
import { Seite, useZurueck } from '@/ui/seite';
import { TERMINFARBE, useFarben } from '@/ui/thema';

const HERKUNFT = { demo: 'Beispieldaten', lokal: 'Aus dieser App', hubspot: 'HubSpot', outlook: 'Outlook', iphone: 'iPhone-Kalender' } as const;
export default function TerminDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(), t = useTermine().find((x) => x.id === id), f = useFarben(), router = useRouter(), zurueck = useZurueck(), aendere = useStore((s) => s.aendereTermin), loesche = useStore((s) => s.loescheTermin);
  if (!t) return <Seite titel="Termin"><Leer Icon={CalendarX} titel="Termin nicht gefunden" text="Er wurde verschoben oder gelöscht." /></Seite>;
  const art = TERMINART[t.art], c = TERMINFARBE[t.art], los = abfahrt(t), eigen = t.quelle === 'lokal' || t.quelle === 'demo';
  const zeilen = [
    { Icon: Clock, titel: datumLang(tagVon(new Date(t.start))), unter: zeitspanne(t) }, t.person && { Icon: UserRound, titel: t.person, unter: t.firma }, t.ort && { Icon: MapPin, titel: t.ort },
    los && { Icon: CarFront, titel: `Abfahrt ${uhrzeit(los)}`, unter: `${t.fahrzeitMin} Min. Fahrt und 10 Min. Puffer eingeplant` }, t.telefon && { Icon: Phone, titel: t.telefon }, t.notiz && { Icon: MessageSquareText, titel: 'Notiz', unter: t.notiz },
  ].filter((x) => !!x);
  return (
    <Seite titel={art.name}>
      <Reihe style={{ gap: 14 }}><View style={{ width: 52, height: 52, borderRadius: 17, backgroundColor: c + '2E', alignItems: 'center', justifyContent: 'center' }}><art.Icon size={25} color={f.hell ? f.text : c} /></View><View style={{ flex: 1 }}><T g="titel" s="stark">{t.firma ?? t.titel}</T>{t.firma && <T ton="leise">{t.titel}</T>}</View></Reihe>
      <Karte style={{ paddingVertical: 4 }}>{zeilen.map((z, i) => <View key={z.titel + i}>{i > 0 && <Trenner />}<Zeile farbe={c} {...z} /></View>)}</Karte>
      {t.teams && <Knopf titel="Teams beitreten" Icon={Video} onPress={() => links.teams(t.teams!)} />}
      {t.ort && <Knopf titel="Route in Apple Karten" art={t.teams ? 'leise' : 'voll'} Icon={MapPin} onPress={() => links.navigation(t.ort!)} />}
      {t.telefon && <Knopf titel="Anrufen" Icon={Phone} art={t.teams || t.ort ? 'leise' : 'voll'} onPress={() => links.telefon(t.telefon!)} />}
      {eigen && t.art !== 'geburtstag' && <Knopf titel={t.erledigt ? 'Wieder öffnen' : 'Als erledigt markieren'} art="leise" Icon={t.erledigt ? RotateCcw : CircleCheck} onPress={() => { haptik.erfolg(); aendere(t.id, { erledigt: !t.erledigt }); }} />}
      <Knopf titel="Gespräch dokumentieren" art="leise" Icon={MessageSquareText} onPress={() => router.push({ pathname: '/neu/gespraech', params: { firma: t.firma ?? '' } })} />
      {eigen ? <Knopf titel="Termin löschen" art="gefahr" Icon={Trash2} onPress={() => frage('Termin löschen?', t.titel, 'Löschen', () => { zurueck(); loesche(t.id); }, true)} /> : <T g="klein" ton="leise" mitte>{HERKUNFT[t.quelle]}. Änderungen bitte dort vornehmen.</T>}
    </Seite>
  );
}
