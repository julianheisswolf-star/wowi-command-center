import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LOGO } from '@/marke/logo';
import { MARKE, useFarben } from './thema';

/** Originallogo in Weiß und Orange. Im hellen Modus auf dunkler Fläche, damit es unverändert bleiben kann. */
export function Logo({ hoehe = 26 }: { hoehe?: number }) {
  const f = useFarben(), rand = Math.round(hoehe * 0.25);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="wowi energy solutions" style={[{ alignSelf: 'flex-start' }, f.hell && { backgroundColor: MARKE.nacht, borderRadius: 8, paddingHorizontal: rand * 1.4, paddingVertical: rand * 0.7 }]}>
      <SvgXml xml={LOGO.svg} height={hoehe} width={hoehe * LOGO.verhaeltnis} />
    </View>
  );
}
