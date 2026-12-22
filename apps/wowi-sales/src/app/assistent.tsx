import { useRouter } from 'expo-router';
import { Lightbulb, Moon, Sunrise, Target, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { empfehlungen, gefaehrdet, morgenbriefing, tagesabschluss, zielanalyse } from '@/domain/briefing';
import { stundeVon } from '@/domain/zeit';
import { useStore } from '@/store';
import { useJetzt, useLage } from '@/store/abgeleitet';
import { Karte, Reihe, T, Trenner, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

function Block({ Icon, titel, children, style }: { Icon: LucideIcon; titel: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const f = useFarben();
  return <Karte style={[{ gap: 8 }, style]}><Reihe><Icon size={18} color={f.akzentText} /><T s="stark">{titel}</T></Reihe>{children}</Karte>;
}
/** Blendet Beträge auch in den Texten aus. */
const geheim = (t: string, an: boolean) => (an ? t.replace(/[\d.]+(?:,\d+)?\u00a0€/g, '••••\u00a0€') : t);
export default function Assistent() {
  const l = useLage(), f = useFarben(), router = useRouter(), abend = stundeVon(useJetzt()) >= 15, an = useStore((s) => s.einstellungen.verborgen), gefahr = gefaehrdet(l.angebote, l.heute).slice(0, 3), tipps = empfehlungen(l).slice(0, 3);
  const morgen = <Block key="m" Icon={Sunrise} titel="Tagesbriefing"><T g="kopf" s="mittel">{geheim(morgenbriefing(l), an)}</T></Block>, tag = <Block key="t" Icon={Moon} titel="Tageszusammenfassung"><T>{geheim(tagesabschluss(l), an)}</T></Block>;
  return (
    <Seite blatt titel="Assistent">
      {abend ? [tag, morgen] : morgen}
      <Block Icon={Target} titel="Zielanalyse"><T>{geheim(zielanalyse(l), an)}</T></Block>
      {tipps.length > 0 && <Block Icon={Lightbulb} titel="Als Nächstes">{tipps.map((t, i) => <Reihe key={t} style={{ alignItems: 'flex-start', gap: 10 }}><T s="stark" ton="akzentText">{i + 1}</T><T style={{ flex: 1 }}>{geheim(t, an)}</T></Reihe>)}</Block>}
      {gefahr.length > 0 && <Karte style={{ paddingVertical: 4 }}>{gefahr.map((g, i) => <View key={g.angebot.id}>{i > 0 && <Trenner />}<Zeile Icon={TriangleAlert} farbe={f.schlecht} titel={g.angebot.firma} unter={g.grund} onPress={() => router.replace('/angebote')} /></View>)}</Karte>}
      <T g="klein" ton="leise" mitte>Nach festen Regeln aus deinen Daten berechnet. Ein KI-Modell ist noch nicht angeschlossen, es verlässt nichts dein iPhone.</T>
    </Seite>
  );
}
