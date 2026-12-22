import { Bell, Sunrise } from 'lucide-react-native';
import { Platform } from 'react-native';
import { erlaube } from '@/services/erinnerungen';
import { frage, links, sage } from '@/services/geraet';
import { useStore } from '@/store';
import { Abschnitt, Chip, Karte, Schalter, T, Trenner, Umbruch, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';

export default function Mitteilungen() {
  const { erinnerungen: e, arbeitszeit } = useStore((s) => s.einstellungen), setze = useStore((s) => s.setze);
  const schalte = async (k: 'termine' | 'tagesstart', an: boolean) => {
    if (an && Platform.OS === 'web') return sage('Nur auf dem iPhone', 'Mitteilungen verschickt die App, nicht diese Vorschau.');
    if (an && !(await erlaube())) return frage('Mitteilungen sind gesperrt', 'Erlaube sie in den iPhone-Einstellungen.', 'Einstellungen öffnen', () => void links.einstellungen());
    setze({ erinnerungen: { ...e, [k]: an } });
  };
  return (
    <Seite titel="Benachrichtigungen">
      <Karte style={{ paddingVertical: 4 }}><Zeile Icon={Bell} titel="Vor Terminen" unter="Im Außendienst plus Fahrzeit" rechts={<Schalter name="Vor Terminen erinnern" an={e.termine} onWechsel={(an) => void schalte('termine', an)} />} /><Trenner /><Zeile Icon={Sunrise} titel="Tagesstart" unter={`An Arbeitstagen um ${arbeitszeit.von} Uhr`} rechts={<Schalter name="Tagesstart" an={e.tagesstart} onWechsel={(an) => void schalte('tagesstart', an)} />} /></Karte>
      {e.termine && <Abschnitt titel="Vorlauf"><Umbruch>{[5, 15, 30, 60].map((v) => <Chip key={v} titel={`${v} Min.`} an={v === e.vorlaufMin} onPress={() => setze({ erinnerungen: { ...e, vorlaufMin: v } })} />)}</Umbruch></Abschnitt>}
      <T g="klein" ton="leise">Beträge stehen nie in Mitteilungen, weil sie auf dem Sperrbildschirm sichtbar sind.</T>
    </Seite>
  );
}
