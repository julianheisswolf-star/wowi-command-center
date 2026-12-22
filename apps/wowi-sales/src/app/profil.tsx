import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { Award, Bell, CalendarRange, Database, EyeOff, Gauge, Link2, LockKeyhole, Palette, Percent, Target, Vibrate, type LucideIcon } from 'lucide-react-native';
import { Platform, View } from 'react-native';
import { frage, sage, sperre } from '@/services/geraet';
import { useStore } from '@/store';
import { Abschnitt, Druck, Karte, Reihe, Schalter, Segment, T, Trenner, Zeile } from '@/ui/basis';
import { Avatar } from '@/ui/avatar';
import { Seite } from '@/ui/seite';

export default function Profil() {
  const router = useRouter(), e = useStore((s) => s.einstellungen), setze = useStore((s) => s.setze), modus = useStore((s) => s.modus);
  const bild = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.3, base64: true, exif: false });
    const b = r.assets?.[0]; if (!b?.base64) return;
    if (b.base64.length > 1_500_000) return sage('Bild zu groß', 'Bitte wähle ein kleineres Bild.');
    setze({ bild: `data:${b.mimeType ?? 'image/jpeg'};base64,${b.base64}` });
  };
  const sperren = async (an: boolean) => {
    if (an && !(await sperre.moeglich())) return sage('Nicht verfügbar', Platform.OS === 'web' ? 'Die Sperre gibt es nur in der App auf dem iPhone.' : 'Richte zuerst Face ID oder einen Code auf dem iPhone ein.');
    // Auch das Abschalten verlangt die Prüfung, sonst wäre die Sperre an einem offenen Gerät wertlos.
    if (await sperre.oeffne()) setze({ sperre: an });
  };
  const gruppe = (zeilen: { Icon: LucideIcon; titel: string; unter?: string; ziel: Href }[]) => <Karte style={{ paddingVertical: 4 }}>{zeilen.map(({ ziel, ...z }, i) => <View key={z.titel}>{i > 0 && <Trenner />}<Zeile {...z} onPress={() => router.push(ziel)} /></View>)}</Karte>;
  return (
    <Seite titel="Profil">
      <Druck onPress={() => (e.bild ? frage('Profilbild entfernen?', 'Danach stehen wieder deine Initialen da.', 'Entfernen', () => setze({ bild: undefined })) : void bild())} name={e.bild ? 'Profilbild entfernen' : 'Profilbild wählen'} hit={0}><Reihe style={{ gap: 16 }}><Avatar groesse={72} /><View style={{ flex: 1 }}><T g="titel" s="stark" passend>{e.name}</T><T ton="leise">{e.position}</T><T g="klein" ton="leise">{e.firma}</T></View></Reihe></Druck>
      {gruppe([{ Icon: Award, titel: 'Erfolge und Serie', ziel: '/erfolge' }, { Icon: Target, titel: 'Vertriebsziele', ziel: '/einstellungen/ziele' }, { Icon: Percent, titel: 'Provisionsmodell', unter: 'Vorläufige Annahme, bitte prüfen', ziel: '/einstellungen/provision' }, { Icon: Gauge, titel: 'Leistungsstatus', ziel: '/einstellungen/status' }, { Icon: CalendarRange, titel: 'Arbeitszeit und Urlaub', ziel: '/einstellungen/arbeitszeit' }])}
      {gruppe([{ Icon: Link2, titel: 'Schnittstellen', unter: 'Outlook, iPhone-Kalender, HubSpot', ziel: '/einstellungen/schnittstellen' }, { Icon: Bell, titel: 'Benachrichtigungen', ziel: '/einstellungen/mitteilungen' }, { Icon: Database, titel: 'Daten und Datenschutz', unter: modus === 'demo' ? 'Demomodus mit Beispieldaten' : 'Eigene Daten', ziel: '/einstellungen/daten' }])}
      <Abschnitt titel="Darstellung und Schutz"><Karte style={{ paddingVertical: 8 }}>
        <View style={{ gap: 10, paddingVertical: 6 }}><Reihe><Palette size={17} color="#8E9BFF" /><T s="mittel">Erscheinungsbild</T></Reihe><Segment klein wert={e.design} onWahl={(design) => setze({ design })} werte={[{ wert: 'dunkel', name: 'Dunkel' }, { wert: 'hell', name: 'Hell' }, { wert: 'system', name: 'Automatisch' }]} /></View>
        <Trenner /><Zeile Icon={EyeOff} titel="Finanzdaten ausblenden" rechts={<Schalter name="Finanzdaten ausblenden" an={e.verborgen} onWechsel={(verborgen) => setze({ verborgen })} />} />
        <Trenner /><Zeile Icon={LockKeyhole} titel="Mit Face ID sperren" rechts={<Schalter name="Mit Face ID sperren" an={e.sperre} onWechsel={(an) => void sperren(an)} />} />
        <Trenner /><Zeile Icon={Vibrate} titel="Haptisches Feedback" rechts={<Schalter name="Haptisches Feedback" an={e.haptik} onWechsel={(haptik) => setze({ haptik })} />} />
      </Karte></Abschnitt>
    </Seite>
  );
}
