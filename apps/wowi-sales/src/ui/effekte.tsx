import { CircleCheck } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useOberflaeche } from '@/store';
import { Reihe, T } from './basis';
import { MARKE, useFarben, useRaender } from './thema';

const FARBEN = [MARKE.orange, '#FFD27A', MARKE.petrol, '#FFFFFF', '#3CCB7F'];
function Schnipsel({ x, i, hoehe }: { x: number; i: number; hoehe: number }) {
  const v = useSharedValue(0), dreh = (i % 2 ? 1 : -1) * (240 + (i * 53) % 400), weit = Math.sin(i * 1.7) * 70;
  useEffect(() => { v.value = withDelay((i * 37) % 500, withTiming(1, { duration: 2100 + (i * 71) % 900, easing: Easing.bezier(0.2, 0.6, 0.6, 1) })); }, [i, v]);
  const a = useAnimatedStyle(() => ({ opacity: v.value > 0.8 ? (1 - v.value) * 5 : 1, transform: [{ translateX: x + weit * v.value }, { translateY: -30 + v.value * hoehe * 0.85 }, { rotate: `${dreh * v.value}deg` }] }));
  return <Animated.View style={[{ position: 'absolute', width: 7 + (i % 3) * 2, height: 11, borderRadius: 2, backgroundColor: FARBEN[i % FARBEN.length] }, a]} />;
}
/** Konfetti fällt einmal je erreichtem Ziel. Bei reduzierter Bewegung bleibt es weg, die Meldung reicht. */
export function Konfetti() {
  const nr = useOberflaeche((s) => s.konfetti), { width, height } = useWindowDimensions(), ruhig = useReducedMotion(), [an, setze] = useState(false);
  useEffect(() => { if (!nr || ruhig) return; setze(true); const t = setTimeout(() => setze(false), 3700); return () => clearTimeout(t); }, [nr, ruhig]);
  const xs = useMemo(() => Array.from({ length: 56 }, (_, i) => ((i * 0.618) % 1) * width), [width]);
  return an ? <View key={nr} pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 30, overflow: 'hidden' }]}>{xs.map((x, i) => <Schnipsel key={i} x={x} i={i} hoehe={height} />)}</View> : null;
}
export function Meldung() {
  const m = useOberflaeche((s) => s.meldung), f = useFarben(), r = useRaender(), [an, setze] = useState(false);
  useEffect(() => { if (!m) return; setze(true); const t = setTimeout(() => setze(false), 2400); return () => clearTimeout(t); }, [m]);
  return an && m ? (
    <Animated.View key={m.nr} entering={FadeInDown.duration(220)} exiting={FadeOut.duration(160)} pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', zIndex: 40, bottom: r.bottom + 92, alignSelf: 'center', maxWidth: '88%', backgroundColor: f.hell ? MARKE.nacht : '#2B333B', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 11, boxShadow: '0px 8px 24px rgba(0,0,0,0.35)' }}>
      <Reihe><CircleCheck size={18} color={MARKE.orange} /><T g="klein" s="fett" style={{ color: '#fff', flexShrink: 1 }}>{m.text}</T></Reihe>
    </Animated.View>
  ) : null;
}
