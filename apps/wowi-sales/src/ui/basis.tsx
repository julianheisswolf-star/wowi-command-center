import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { euro, liesZahl, zahl } from '@/domain/format';
import { haptik } from '@/services/geraet';
import { useStore } from '@/store';
import { ABSTAND, GROESSE, MARKE, RADIUS, SCHRIFT, useFarben, useMass, useRaender } from './thema';

type Ton = 'text' | 'leise' | 'matt' | 'akzentText' | 'gut' | 'schlecht' | 'petrol' | 'aufAkzent';
export function T({ g = 'text', s = 'normal', ton = 'text', mitte, zeilen, style, children, passend, kopf }: { g?: keyof typeof GROESSE; s?: keyof typeof SCHRIFT; ton?: Ton; mitte?: boolean; zeilen?: number; style?: StyleProp<TextStyle>; children: ReactNode; passend?: boolean; kopf?: boolean }) {
  const f = useFarben();
  return (
    <Text accessibilityRole={kopf ? 'header' : undefined} maxFontSizeMultiplier={g === 'riese' || g === 'gross' ? 1.15 : 1.35} numberOfLines={zeilen ?? (passend ? 1 : undefined)} adjustsFontSizeToFit={passend} minimumFontScale={0.6}
      style={[{ fontFamily: SCHRIFT[s], fontSize: GROESSE[g], lineHeight: Math.round(GROESSE[g] * (GROESSE[g] > 20 ? 1.18 : 1.36)), color: f[ton], textAlign: mitte ? 'center' : undefined, fontVariant: ['tabular-nums'] }, style]}>
      {children}
    </Text>
  );
}

/** Federnder Druckpunkt mit Tippgefühl, mindestens 44 Punkte hoch bedienbar. */
const AP = Animated.createAnimatedComponent(Pressable);
export function Druck({ onPress, children, style, name, rolle = 'button', aus, gewaehlt, hit = 6, tief = 0.97 }: { onPress: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; name?: string; rolle?: 'button' | 'tab' | 'checkbox' | 'link' | 'radio'; aus?: boolean; gewaehlt?: boolean; hit?: number; tief?: number }) {
  const d = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: d.value }] }));
  return (
    <AP onPress={() => { haptik.leicht(); onPress(); }} disabled={aus} hitSlop={hit} accessibilityRole={rolle} accessibilityLabel={name} accessibilityState={{ disabled: aus, ...(rolle === 'checkbox' ? { checked: !!gewaehlt } : { selected: gewaehlt }) }}
      onPressIn={() => { d.value = withTiming(tief, { duration: 90 }); }} onPressOut={() => { d.value = withSpring(1, { damping: 16, stiffness: 320 }); }} style={[style, aus && { opacity: 0.45 }, a]}>
      {children}
    </AP>
  );
}

export function Karte({ children, style, onPress, name, flach }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; name?: string; flach?: boolean }) {
  const f = useFarben();
  const form: ViewStyle = { borderRadius: RADIUS.karte, borderCurve: 'continuous', overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: f.linie, backgroundColor: f.karte };
  const innen = <><LinearGradient pointerEvents="none" colors={[flach ? f.karte : f.karteOben, f.karte]} style={StyleSheet.absoluteFill} /><View style={[{ padding: ABSTAND.l }, style]}>{children}</View></>;
  const schatten: ViewStyle = { borderRadius: RADIUS.karte, boxShadow: f.hell ? '0px 6px 20px rgba(13,28,40,0.07)' : '0px 8px 24px rgba(0,0,0,0.35)' };
  return onPress ? <Druck onPress={onPress} name={name} hit={0} tief={0.985} style={schatten}><View style={form}>{innen}</View></Druck> : <View style={schatten}><View style={form}>{innen}</View></View>;
}

/** Hauptknopf mit der gekappten Ecke der wowi-Website. */
export function Knopf({ titel, onPress, Icon, art = 'voll', aus, klein, style }: { titel: string; onPress: () => void; Icon?: LucideIcon; art?: 'voll' | 'leise' | 'gefahr'; aus?: boolean; klein?: boolean; style?: StyleProp<ViewStyle> }) {
  const f = useFarben();
  const [b, setzeB] = useState(0);
  const h = klein ? 40 : 52, r = 12, k = klein ? 11 : 15;
  const farbe = art === 'voll' ? f.akzent : f.erhoben, text: Ton = art === 'voll' ? 'aufAkzent' : art === 'gefahr' ? 'schlecht' : 'text';
  return (
    <Druck onPress={onPress} aus={aus} name={titel} style={style}>
      <View onLayout={(e) => setzeB(e.nativeEvent.layout.width)} style={{ height: h, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: klein ? 14 : 18 }}>
        {b > 0 && <Svg width={b} height={h} style={StyleSheet.absoluteFill}><Path d={`M${r} 0H${b - k}L${b} ${k}V${h - r}Q${b} ${h} ${b - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`} fill={farbe} /></Svg>}
        {Icon && <View><Icon size={klein ? 16 : 19} color={f[text]} strokeWidth={2.2} /></View>}
        <T s="fett" g={klein ? 'klein' : 'text'} ton={text} zeilen={1}>{titel}</T>
      </View>
    </Druck>
  );
}
export function Rund({ Icon, onPress, name, punkt, farbe }: { Icon: LucideIcon; onPress: () => void; name: string; punkt?: boolean; farbe?: string }) {
  const f = useFarben();
  return (
    <Druck onPress={onPress} name={name} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: f.karte, borderWidth: StyleSheet.hairlineWidth, borderColor: f.linie, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={19} color={farbe ?? f.text} strokeWidth={1.9} />
      {punkt && <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: f.akzent, borderWidth: 1.5, borderColor: f.karte }} />}
    </Druck>
  );
}

export function Segment<W extends string>({ werte, wert, onWahl, klein }: { werte: { wert: W; name: string }[]; wert: W; onWahl: (w: W) => void; klein?: boolean }) {
  const f = useFarben(), ruhig = useReducedMotion();
  const [b, setzeB] = useState(0);
  const i = Math.max(0, werte.findIndex((w) => w.wert === wert)), teil = (b - 6) / werte.length, x = useSharedValue(0);
  useEffect(() => { x.value = ruhig ? i * teil : withSpring(i * teil, { damping: 22, stiffness: 260, mass: 0.7 }); }, [i, teil, ruhig, x]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const h = klein ? 32 : 40;
  return (
    <View onLayout={(e) => setzeB(e.nativeEvent.layout.width)} accessibilityRole="tablist" style={{ flexDirection: 'row', height: h, padding: 3, borderRadius: h / 2, backgroundColor: f.erhoben }}>
      {b > 0 && <Animated.View style={[{ position: 'absolute', top: 3, left: 3, height: h - 6, width: teil, borderRadius: h / 2, backgroundColor: f.hell ? '#FFFFFF' : '#39424B' }, a]} />}
      {werte.map((w) => (
        <Pressable key={w.wert} accessibilityRole="tab" accessibilityLabel={w.name} accessibilityState={{ selected: w.wert === wert }} hitSlop={{ top: 6, bottom: 6 }} onPress={() => { if (w.wert !== wert) { haptik.leicht(); onWahl(w.wert); } }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <T g="klein" s={w.wert === wert ? 'fett' : 'mittel'} ton={w.wert === wert ? 'text' : 'leise'} zeilen={1}>{w.name}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Chip({ titel, an, onPress, Icon, farbe }: { titel: string; an?: boolean; onPress: () => void; Icon?: LucideIcon; farbe?: string }) {
  const f = useFarben();
  return (
    <Druck onPress={onPress} name={titel} rolle="radio" gewaehlt={an} style={{ height: 38, paddingHorizontal: 13, borderRadius: 19, flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: an ? (f.hell ? '#FFE9C4' : 'rgba(245,156,0,0.18)') : f.erhoben, borderWidth: 1, borderColor: an ? f.akzent : 'transparent' }}>
      {Icon && <Icon size={15} color={farbe ?? (an ? f.akzentText : f.leise)} strokeWidth={2.1} />}
      <T g="klein" s={an ? 'fett' : 'mittel'} ton={an ? 'text' : 'leise'} zeilen={1}>{titel}</T>
    </Druck>
  );
}
export const Reihe = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: ABSTAND.s }, style]}>{children}</View>;
export const Umbruch = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: ABSTAND.s }}>{children}</View>;
export const Trenner = () => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: useFarben().linie }} />;

export function Abschnitt({ titel, mehr, onMehr, children, style }: { titel: string; mehr?: string; onMehr?: () => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: ABSTAND.s }, style]}>
      <Reihe style={{ justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <T s="fett" g="kopf" kopf>{titel}</T>
        {onMehr && <Druck onPress={onMehr} name={mehr} rolle="link" hit={12}><T g="klein" s="fett" ton="akzentText">{mehr}</T></Druck>}
      </Reihe>
      {children}
    </View>
  );
}
export function Zeile({ Icon, farbe, titel, unter, rechts, onPress, name, pfeil }: { Icon?: LucideIcon; farbe?: string; titel: string; unter?: string; rechts?: ReactNode; onPress?: () => void; name?: string; pfeil?: boolean }) {
  const f = useFarben();
  const inhalt = (
    <Reihe style={{ minHeight: 54, paddingVertical: 8, gap: ABSTAND.m }}>
      {Icon && <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: (farbe ?? f.akzent) + (f.hell ? '22' : '26') }}><Icon size={18} color={f.hell && !farbe ? f.akzentText : (farbe ?? f.akzent)} strokeWidth={2} /></View>}
      <View style={{ flex: 1, minWidth: 0 }}><T s="mittel" zeilen={1}>{titel}</T>{unter ? <T g="klein" ton="leise" zeilen={2}>{unter}</T> : null}</View>
      {typeof rechts === 'string' ? <T g="klein" ton="leise" s="mittel" zeilen={1} style={{ maxWidth: 150 }}>{rechts}</T> : rechts}
      {(pfeil ?? (!!onPress && rechts === undefined)) && <ChevronRight size={17} color={f.matt} />}
    </Reihe>
  );
  return onPress ? <Druck onPress={onPress} name={name ?? titel} hit={0} tief={0.985}>{inhalt}</Druck> : inhalt;
}
export function Leer({ Icon, titel, text, knopf, onPress }: { Icon: LucideIcon; titel: string; text: string; knopf?: string; onPress?: () => void }) {
  const f = useFarben();
  return (
    <View style={{ alignItems: 'center', gap: ABSTAND.s, paddingVertical: ABSTAND.l }}>
      <Icon size={26} color={f.matt} strokeWidth={1.6} />
      <T s="fett" mitte>{titel}</T><T g="klein" ton="leise" mitte style={{ maxWidth: 270 }}>{text}</T>
      {knopf && onPress && <Knopf klein art="leise" titel={knopf} onPress={onPress} style={{ marginTop: 4 }} />}
    </View>
  );
}
export function Balken({ anteil, farbe, hoehe = 7, name }: { anteil: number; farbe?: string; hoehe?: number; name?: string }) {
  const f = useFarben(), ruhig = useReducedMotion(), b = useSharedValue(0), ziel = Math.max(0, Math.min(1, anteil || 0));
  useEffect(() => { b.value = ruhig ? ziel : withTiming(ziel, { duration: 700 }); }, [ziel, ruhig, b]);
  const a = useAnimatedStyle(() => ({ width: `${b.value * 100}%` }));
  return <View accessibilityRole="progressbar" accessibilityLabel={name} accessibilityValue={{ min: 0, max: 100, now: Math.round(ziel * 100) }} style={{ height: hoehe, borderRadius: hoehe, backgroundColor: f.spur, overflow: 'hidden' }}><Animated.View style={[{ height: '100%', borderRadius: hoehe, backgroundColor: farbe ?? f.akzent }, a]} /></View>;
}

/** Beträge mit Ausblendfunktion. Überall benutzen, wo Geld steht. */
export function useBetrag() {
  const verborgen = useStore((s) => s.einstellungen.verborgen);
  return (n: number, f: (n: number) => string = euro) => (verborgen ? '••••\u00a0€' : f(n));
}
export function Demo() {
  const f = useFarben();
  return useStore((s) => s.modus) === 'demo' ? <View accessibilityLabel="Demomodus, Beispieldaten" style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 7, backgroundColor: f.petrol + '30' }}><T g="winzig" s="stark" ton="petrol" style={{ letterSpacing: 0.8 }}>DEMO</T></View> : null;
}
export function Schalter({ an, onWechsel, name }: { an: boolean; onWechsel: (an: boolean) => void; name: string }) {
  const f = useFarben();
  return <Switch {...(Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : null)} value={an} accessibilityLabel={name} onValueChange={(w) => { haptik.leicht(); onWechsel(w); }} trackColor={{ true: f.akzent, false: f.hell ? '#CBD2D9' : '#3A434C' }} thumbColor="#FFFFFF" ios_backgroundColor={f.hell ? '#CBD2D9' : '#3A434C'} />;
}

export function Eingabe({ titel, fehler, einheit, style, ...p }: TextInputProps & { titel: string; fehler?: string | null; einheit?: string }) {
  const f = useFarben(), [fokus, setze] = useState(false);
  return (
    <View style={[{ gap: 6 }, style as StyleProp<ViewStyle>]}>
      <T g="klein" s="mittel" ton="leise">{titel}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 50, borderRadius: RADIUS.mittel, borderCurve: 'continuous', backgroundColor: f.erhoben, borderWidth: 1, borderColor: fehler ? f.schlecht : fokus ? f.akzent : 'transparent', paddingHorizontal: 14 }}>
        <TextInput {...p} accessibilityLabel={titel} placeholderTextColor={f.matt} keyboardAppearance={f.hell ? 'light' : 'dark'} selectionColor={f.akzent} onFocus={() => setze(true)} onBlur={(e) => { setze(false); p.onBlur?.(e); }}
          style={[{ flex: 1, minWidth: 0, color: f.text, fontFamily: SCHRIFT.mittel, fontSize: 16, paddingVertical: 12 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as unknown as TextStyle), p.multiline && { minHeight: 96, textAlignVertical: 'top' }]} />
        {einheit && <T ton="leise" s="mittel">{einheit}</T>}
      </View>
      {fehler ? <T g="klein" ton="schlecht">{fehler}</T> : null}
    </View>
  );
}
/** Zahlenfeld mit deutscher Schreibweise. Meldet null, solange nichts Gültiges dasteht. */
export function Zahlfeld({ wert, onWert, stellen = 0, max = 1e12, min = 0, onBlur, ...p }: Omit<TextInputProps, 'value' | 'onChangeText'> & { titel: string; einheit?: string; wert: number | null; onWert: (n: number | null) => void; stellen?: number; max?: number; min?: number }) {
  const zeige = (n: number | null) => (n === null ? '' : zahl(n, stellen).replace(/,?0+$/, (m) => (m.startsWith(',') ? '' : m)));
  const [text, setze] = useState(zeige(wert)), n = liesZahl(text), falsch = text !== '' && (n === null || n < min || n > max);
  return <Eingabe {...p} value={text} keyboardType="decimal-pad" fehler={falsch ? (n === null ? 'Bitte eine Zahl eingeben' : `Erlaubt sind ${zahl(min)} bis ${zahl(max)}`) : null}
    onChangeText={(t) => { setze(t); const x = liesZahl(t); onWert(x !== null && x >= min && x <= max ? x : null); }} onBlur={(e) => { if (n !== null && !falsch) setze(zeige(n)); onBlur?.(e); }} />;
}

/** Grundgerüst der Hauptansichten: hält Abstand zu Dynamic Island und Navigationsleiste. */
export function Ansicht({ kopf, children }: { kopf: ReactNode; children: ReactNode }) {
  const f = useFarben(), r = useRaender(), m = useMass();
  return (
    <View style={{ flex: 1, backgroundColor: f.grund }}>
      {!f.hell && <LinearGradient pointerEvents="none" colors={['rgba(245,156,0,0.10)', 'rgba(13,28,40,0.35)', 'rgba(0,0,0,0)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 330 }} />}
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: r.top + 4, paddingHorizontal: m.rand, paddingBottom: r.bottom + 96, gap: ABSTAND.m, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        {kopf}{children}
      </ScrollView>
      <LinearGradient pointerEvents="none" colors={[f.grund, f.grund + '00']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: r.top + 6 }} />
    </View>
  );
}
export function Titelzeile({ titel, rechts }: { titel: string; rechts?: ReactNode }) {
  return <Reihe style={{ minHeight: 46, justifyContent: 'space-between' }}><Reihe style={{ flexShrink: 1 }}><T g="gross" s="stark" kopf zeilen={1}>{titel}</T><Demo /></Reihe><Reihe>{rechts}</Reihe></Reihe>;
}
/** Dachlinie aus dem wowi-Zeichen als ruhiges Hintergrundmotiv. */
export function Dachlinie({ breite = 150, hoehe = 90, deckkraft = 0.16 }: { breite?: number; hoehe?: number; deckkraft?: number }) {
  return <Svg pointerEvents="none" width={breite} height={hoehe} viewBox="0 0 150 90" style={{ position: 'absolute', right: -6, bottom: -4, opacity: deckkraft }}><Path d="M0 84H92V46L116 6L140 46V90" stroke={MARKE.orange} strokeWidth={2.4} fill="none" /></Svg>;
}
