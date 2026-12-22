import { Image, View } from 'react-native';
import { useStore } from '@/store';
import { Druck, T } from './basis';
import { MARKE } from './thema';

export function Avatar({ groesse = 40, onPress }: { groesse?: number; onPress?: () => void }) {
  const e = useStore((s) => s.einstellungen);
  const bild = <View style={{ width: groesse, height: groesse, borderRadius: groesse / 2, overflow: 'hidden', backgroundColor: MARKE.nacht, borderWidth: 1.5, borderColor: MARKE.orange, alignItems: 'center', justifyContent: 'center' }}>
    {e.bild ? <Image source={{ uri: e.bild }} style={{ width: groesse, height: groesse }} /> : <T s="stark" style={{ color: '#fff', fontSize: groesse * 0.36, lineHeight: groesse * 0.5 }}>{e.name.split(/\s+/).map((x) => x[0] ?? '').join('').slice(0, 2).toUpperCase()}</T>}
  </View>;
  return onPress ? <Druck onPress={onPress} name="Profil und Einstellungen">{bild}</Druck> : bild;
}

