import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { achse, zahl } from '@/domain/format';
import { haptik } from '@/services/geraet';
import { T } from './basis';
import { MARKE, SCHRIFT, useFarben } from './thema';

const ACircle = Animated.createAnimatedComponent(Circle), APath = Animated.createAnimatedComponent(Path), ARect = Animated.createAnimatedComponent(Rect);

/** Fortschrittsring. Über 100 % läuft ein zweiter, hellerer Bogen darüber. */
export function Ring({ anteil, groesse, staerke = 15, children, name }: { anteil: number; groesse: number; staerke?: number; children?: ReactNode; name: string }) {
  const f = useFarben(), ruhig = useReducedMotion(), id = useId().replace(/:/g, '');
  const r = (groesse - staerke) / 2, u = 2 * Math.PI * r, mitte = groesse / 2, wert = Math.max(0, Math.min(2, Number.isFinite(anteil) ? anteil : 0)), v = useSharedValue(0);
  useEffect(() => { v.value = ruhig ? wert : withTiming(wert, { duration: 1100, easing: Easing.out(Easing.cubic) }); }, [wert, ruhig, v]);
  const eins = useAnimatedProps(() => ({ strokeDashoffset: u * (1 - Math.min(1, v.value)) })), zwei = useAnimatedProps(() => ({ strokeDashoffset: u * (1 - Math.max(0, v.value - 1)) }));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={name} accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(1, wert) * 100), text: `${Math.round(wert * 100)} Prozent` }} style={{ width: groesse, height: groesse, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={groesse} height={groesse} style={{ position: 'absolute' }}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFC04D" /><Stop offset="0.55" stopColor={MARKE.orange} /><Stop offset="1" stopColor={MARKE.orangeTief} /></LinearGradient></Defs>
        <Circle cx={mitte} cy={mitte} r={r} stroke={f.spur} strokeWidth={staerke} fill="none" />
        <G transform={`rotate(-90 ${mitte} ${mitte})`}>
          {wert > 0 && <ACircle cx={mitte} cy={mitte} r={r} stroke={`url(#${id})`} strokeWidth={staerke} strokeLinecap="round" fill="none" strokeDasharray={`${u} ${u}`} animatedProps={eins} />}
          {wert > 1 && <ACircle cx={mitte} cy={mitte} r={r} stroke="#FFE0A3" strokeWidth={staerke * 0.45} strokeLinecap="round" fill="none" strokeDasharray={`${u} ${u}`} animatedProps={zwei} />}
        </G>
      </Svg>
      {children}
    </View>
  );
}

const schoen = (max: number) => { if (max <= 0) return 1; const p = 10 ** Math.floor(Math.log10(max)), n = max / p; return (n <= 1 ? 1 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 7.5 ? 7.5 : 10) * p; };

export interface Linie { name: string; farbe: string; werte: (number | null)[]; art?: 'voll' | 'strich' | 'punkte' }
/** Liniendiagramm mit Ablesen per Finger. `verborgen` nimmt die Achsenwerte weg. */
export function Liniendiagramm({ linien, marken, breite, hoehe = 190, onAblesen, verborgen, name }: { linien: Linie[]; marken: { i: number; text: string }[]; breite: number; hoehe?: number; onAblesen: (i: number | null) => void; verborgen?: boolean; name: string }) {
  const f = useFarben(), ruhig = useReducedMotion(), id = useId().replace(/:/g, '');
  const n = linien[0]?.werte.length ?? 0, L = verborgen ? 8 : 36, O = 10, U = 22, R = 8, b = breite - L - R, h = hoehe - O - U;
  const max = schoen(Math.max(0, ...linien.flatMap((l) => l.werte.map((w) => w ?? 0)))), X = (i: number) => L + (n > 1 ? (b * i) / (n - 1) : b / 2), Y = (w: number) => O + h - (h * w) / max;
  const [i, setze] = useState<number | null>(null), d = useSharedValue(0);
  const pfade = useMemo(() => linien.map((l) => { let p = '', offen = false; l.werte.forEach((w, k) => { if (w === null) { offen = false; return; } p += `${offen ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(w).toFixed(1)}`; offen = true; }); return p; }), [linien, breite, max]);
  useEffect(() => { d.value = 0; d.value = ruhig ? 1 : withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }); }, [pfade[0], ruhig, d]);
  const zeichne = useAnimatedProps(() => ({ strokeDashoffset: 2400 * (1 - d.value) })), blende = useAnimatedProps(() => ({ opacity: d.value }));
  const ab = (e: GestureResponderEvent) => { if (!n) return; const k = Math.max(0, Math.min(n - 1, Math.round(((e.nativeEvent.locationX - L) / Math.max(1, b)) * (n - 1)))); if (k !== i) { haptik.leicht(); setze(k); onAblesen(k); } };
  const los = () => { setze(null); onAblesen(null); };
  const erste = linien[0]!, letzte = erste.werte.reduce<number>((l, w, k) => (w !== null ? k : l), -1);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={name} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={ab} onResponderMove={ab} onResponderRelease={los} onResponderTerminate={los} style={{ width: breite, height: hoehe }}>
      <Svg width={breite} height={hoehe} pointerEvents="none">
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={erste.farbe} stopOpacity={0.28} /><Stop offset="1" stopColor={erste.farbe} stopOpacity={0} /></LinearGradient></Defs>
        {[0, 0.5, 1].map((a) => <G key={a}><Line x1={L} x2={breite - R} y1={Y(max * a)} y2={Y(max * a)} stroke={f.linie} strokeWidth={1} />{!verborgen && <SvgText x={L - 6} y={Y(max * a) + 4} fontSize={10.5} fontFamily={SCHRIFT.mittel} fill={f.matt} textAnchor="end">{achse(max * a)}</SvgText>}</G>)}
        {marken.map((m) => <SvgText key={m.i} x={X(m.i)} y={hoehe - 5} fontSize={10.5} fontFamily={SCHRIFT.mittel} fill={f.matt} textAnchor={m.i === 0 && n > 1 ? 'start' : m.i === n - 1 && n > 1 ? 'end' : 'middle'}>{m.text}</SvgText>)}
        {letzte > 0 && pfade[0] && <APath animatedProps={blende} d={`${pfade[0]}L${X(letzte)} ${Y(0)}L${X(erste.werte.findIndex((w) => w !== null))} ${Y(0)}Z`} fill={`url(#${id})`} />}
        {linien.map((l, k) => pfade[k] ? (l.art && l.art !== 'voll'
          ? <Path key={l.name} d={pfade[k]} stroke={l.farbe} strokeWidth={2} strokeDasharray={l.art === 'punkte' ? '1.5 5' : '6 5'} strokeLinecap="round" fill="none" />
          : <APath key={l.name} d={pfade[k]} stroke={l.farbe} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" fill="none" strokeDasharray="2400 2400" animatedProps={zeichne} />) : null)}
        {i === null && letzte >= 0 && <Circle cx={X(letzte)} cy={Y(erste.werte[letzte]!)} r={5} fill={erste.farbe} stroke={f.karte} strokeWidth={2.5} />}
        {i !== null && <G><Line x1={X(i)} x2={X(i)} y1={O} y2={O + h} stroke={f.leise} strokeWidth={1} />{linien.map((l) => l.werte[i] !== null && l.werte[i] !== undefined ? <Circle key={l.name} cx={X(i)} cy={Y(l.werte[i]!)} r={4.5} fill={l.farbe} stroke={f.karte} strokeWidth={2} /> : null)}</G>}
      </Svg>
    </View>
  );
}

function Saeule({ x, y, b, h, farbe, i }: { x: number; y: number; b: number; h: number; farbe: string; i: number }) {
  const ruhig = useReducedMotion(), v = useSharedValue(0);
  useEffect(() => { v.value = ruhig ? 1 : withDelay(i * 28, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })); }, [ruhig, v, i]);
  const p = useAnimatedProps(() => ({ height: Math.max(0, h * v.value), y: y + h * (1 - v.value) }));
  return <ARect x={x} width={b} rx={Math.min(5, b / 2)} fill={farbe} animatedProps={p} />;
}
export interface Saeulenwert { name: string; kurz: string; teile: { wert: number; farbe: string }[] }
/** Säulen, gestapelt oder nebeneinander. Antippen wählt eine Säule aus. */
export function Saeulendiagramm({ werte, breite, hoehe = 180, wahl, onWahl, gruppiert, verborgen, name }: { werte: Saeulenwert[]; breite: number; hoehe?: number; wahl: number; onWahl: (i: number) => void; gruppiert?: boolean; verborgen?: boolean; name: string }) {
  const f = useFarben(), L = verborgen ? 4 : 34, O = 8, U = 22, h = hoehe - O - U, feld = (breite - L) / Math.max(1, werte.length);
  const max = schoen(Math.max(0, ...werte.map((w) => (gruppiert ? Math.max(...w.teile.map((t) => t.wert)) : w.teile.reduce((a, t) => a + t.wert, 0))))), b = Math.min(30, feld * (gruppiert ? 0.72 : 0.58));
  return (
    <View accessibilityLabel={name} onStartShouldSetResponder={() => true} onResponderRelease={(e) => { const i = Math.floor((e.nativeEvent.locationX - L) / feld); if (i >= 0 && i < werte.length) { haptik.leicht(); onWahl(i); } }} style={{ width: breite, height: hoehe }}>
      <Svg width={breite} height={hoehe} pointerEvents="none">
        {[0, 0.5, 1].map((a) => <G key={a}><Line x1={L} x2={breite} y1={O + h - h * a} y2={O + h - h * a} stroke={f.linie} strokeWidth={1} />{!verborgen && <SvgText x={L - 6} y={O + h - h * a + 4} fontSize={10.5} fontFamily={SCHRIFT.mittel} fill={f.matt} textAnchor="end">{achse(max * a)}</SvgText>}</G>)}
        {werte.map((w, i) => {
          const x0 = L + feld * i + (feld - b) / 2; let oben = O + h;
          return (
            <G key={w.name} opacity={i === wahl ? 1 : 0.5}>
              {w.teile.map((t, k) => { const th = (h * t.wert) / max; if (th <= 0) return null; if (gruppiert) { const tb = b / w.teile.length - 1.5; return <Saeule key={k} i={i} x={x0 + k * (tb + 3)} y={O + h - th} b={tb} h={th} farbe={t.farbe} />; } oben -= th; return <Saeule key={k} i={i} x={x0} y={oben + (k ? 0 : 0)} b={b} h={Math.max(1, th - (k < w.teile.length - 1 && w.teile[k + 1]!.wert > 0 ? 2 : 0))} farbe={t.farbe} />; })}
              <SvgText x={L + feld * i + feld / 2} y={hoehe - 5} fontSize={10.5} fontFamily={i === wahl ? SCHRIFT.stark : SCHRIFT.mittel} fill={i === wahl ? f.text : f.matt} textAnchor="middle">{w.kurz}</SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

/** Vertriebstrichter: Breite nach Wurzelmaßstab, damit kleine Stufen lesbar bleiben. Die Zahlen stehen immer dabei. */
export function Trichter({ stufen, breite }: { stufen: { name: string; wert: number; quote?: string }[]; breite: number }) {
  const f = useFarben(), h = 46, max = Math.max(1, stufen[0]?.wert ?? 1), W = breite * 0.52, w = (n: number) => Math.max(26, W * Math.sqrt(Math.max(0, n) / max));
  const toene = [MARKE.orange, '#E89114', '#BF8B3C', '#6FA096', MARKE.petrol];
  return (
    <View style={{ gap: 3 }}>
      {stufen.map((s, i) => {
        const o = Math.min(W, w(s.wert)), u = Math.min(o, w(stufen[i + 1]?.wert ?? s.wert * 0.7));
        return (
          <View key={s.name} accessible accessibilityLabel={`${s.name}: ${s.wert}${s.quote ? `, ${s.quote}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', height: h }}>
            <Svg width={W} height={h}><Path d={`M${(W - o) / 2 + 4} 0H${(W + o) / 2 - 4}Q${(W + o) / 2} 0 ${(W + o) / 2 - 1} 4L${(W + u) / 2 + 1} ${h - 4}Q${(W + u) / 2} ${h} ${(W + u) / 2 - 4} ${h}H${(W - u) / 2 + 4}Q${(W - u) / 2} ${h} ${(W - u) / 2 - 1} ${h - 4}L${(W - o) / 2 + 1} 4Q${(W - o) / 2} 0 ${(W - o) / 2 + 4} 0Z`} fill={toene[i % toene.length]} opacity={0.92} /></Svg>
            <View style={{ flex: 1, paddingLeft: 12 }}><T g="klein" ton="leise" zeilen={1}>{s.name}</T><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><T s="stark" g="kopf" style={{ color: f.text }}>{zahl(s.wert)}</T>{s.quote && <T g="winzig" ton="leise" s="mittel" zeilen={1}>{s.quote}</T>}</View></View>
          </View>
        );
      })}
    </View>
  );
}
