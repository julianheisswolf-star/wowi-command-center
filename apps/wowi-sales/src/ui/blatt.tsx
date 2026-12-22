import { useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { RADIUS, useFarben, useMass, useRaender } from './thema';

/** Blatt von unten: federt herein, lässt sich nach unten wegziehen oder durch Tippen daneben schließen. */
export function Blatt({ offen, zu, children, name }: { offen: boolean; zu: () => void; children: ReactNode; name: string }) {
  const f = useFarben(), r = useRaender(), m = useMass(), ruhig = useReducedMotion();
  const [da, setzeDa] = useState(offen), y = useSharedValue(700), a = useSharedValue(0);
  useEffect(() => {
    if (offen) { setzeDa(true); a.value = withTiming(1, { duration: 200 }); y.value = ruhig ? 0 : withSpring(0, { damping: 24, stiffness: 240, mass: 0.8 }); }
    else { a.value = withTiming(0, { duration: 180 }); y.value = withTiming(700, { duration: ruhig ? 0 : 220 }, (fertig) => { if (fertig) scheduleOnRN(setzeDa, false); }); }
  }, [offen, ruhig, a, y]);
  useEffect(() => { if (!offen) return; const s = BackHandler.addEventListener('hardwareBackPress', () => { zu(); return true; }); return () => s.remove(); }, [offen, zu]);
  const ziehen = Gesture.Pan().activeOffsetY(8).onUpdate((e) => { y.value = Math.max(0, e.translationY); }).onEnd((e) => { if (e.translationY > 110 || e.velocityY > 700) scheduleOnRN(zu); else y.value = withSpring(0, { damping: 24, stiffness: 240 }); });
  const blatt = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] })), schleier = useAnimatedStyle(() => ({ opacity: a.value }));
  if (!da) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 20, justifyContent: 'flex-end' }]} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: f.schleier }, schleier]}><Pressable accessibilityLabel="Schließen" accessibilityRole="button" onPress={zu} style={{ flex: 1 }} /></Animated.View>
      <GestureDetector gesture={ziehen}>
        <Animated.View accessibilityLabel={name} style={[{ width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: f.karte, borderTopLeftRadius: RADIUS.blatt, borderTopRightRadius: RADIUS.blatt, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: f.linie, paddingHorizontal: m.rand, paddingTop: 10, paddingBottom: r.bottom + 14 }, blatt]}>
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: f.spur, alignSelf: 'center', marginBottom: 14 }} />
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
