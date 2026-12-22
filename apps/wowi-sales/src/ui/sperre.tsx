import { LockKeyhole } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { sperre } from '@/services/geraet';
import { useStore } from '@/store';
import { Knopf, T } from './basis';
import { Logo } from './logo';
import { useFarben } from './thema';

/** Verdeckt die App beim Start, nach dem Zurückkehren und im App-Umschalter, wenn die Sperre an ist. */
export function Sperre() {
  const an = useStore((s) => s.einstellungen.sperre), f = useFarben();
  const [zu, setzeZu] = useState(an), [verdeckt, verdecke] = useState(false), fragt = useRef(false);
  const oeffne = useCallback(async () => {
    if (fragt.current) return;
    fragt.current = true;
    try { if (await sperre.oeffne()) setzeZu(false); } finally { fragt.current = false; }
  }, []);
  const vorher = useRef(an);
  useEffect(() => { if (!an) setzeZu(false); else if (vorher.current) void oeffne(); vorher.current = an; }, [an, oeffne]);
  useEffect(() => {
    const s = AppState.addEventListener('change', (z) => { if (!useStore.getState().einstellungen.sperre) return; verdecke(z !== 'active'); if (z === 'background') setzeZu(true); if (z === 'active' && !fragt.current) setzeZu((x) => { if (x) void oeffne(); return x; }); });
    return () => s.remove();
  }, [oeffne]);
  if (!an || (!zu && !verdeckt)) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: f.grund, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32 }]}>
      <View style={{ position: 'absolute', top: 96 }}><Logo hoehe={44} /></View>
      <LockKeyhole size={36} color={f.akzent} strokeWidth={1.7} /><T g="titel" s="stark">Gesperrt</T>
      {zu && <Knopf titel="Entsperren" onPress={() => void oeffne()} style={{ minWidth: 200 }} />}
    </View>
  );
}
