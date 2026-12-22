import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LOGO } from '@/marke/logo';
import { T } from './basis';
import { useFarben } from './thema';

export function Logo({ hoehe = 30 }: { hoehe?: number }) {
  const f = useFarben();
  if (LOGO) return <View accessibilityRole="image" accessibilityLabel="wowi energy solutions"><SvgXml xml={f.hell ? LOGO.hell : LOGO.dunkel} height={hoehe} width={hoehe * LOGO.verhaeltnis} /></View>;
  return <T s="stark" g="klein" style={{ letterSpacing: 2 }}>WOWI <T s="stark" g="klein" ton="akzentText" style={{ letterSpacing: 2 }}>SALES</T></T>;
}
