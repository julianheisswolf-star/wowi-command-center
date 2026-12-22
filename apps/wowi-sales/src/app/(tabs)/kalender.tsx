import { useRouter } from 'expo-router';
import { CalendarPlus, ChevronLeft, ChevronRight, CircleAlert, Link2, Sun } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { feiertagName, istUrlaub } from '@/domain/arbeitstage';
import { datumLang } from '@/domain/format';
import { spuren } from '@/domain/spuren';
import type { Termin } from '@/domain/typen';
import { MONATE, monatPlus, plusTage, spanne, tagVon, TAGE_KURZ, teile, uhrzeit, vonBerlin, type Tag } from '@/domain/zeit';
import { useStore } from '@/store';
import { useJetzt, useTermine } from '@/store/abgeleitet';
import { abgleichen } from '@/services/abgleich';
import { Ansicht, Druck, Karte, Leer, Reihe, Rund, Segment, T, Titelzeile, Zeile } from '@/ui/basis';
import { TERMINART, TerminKarte, zeitspanne } from '@/ui/bausteine';
import { TERMINFARBE, useFarben, useMass } from '@/ui/thema';

const STUNDE = 58;
const tageVon = (von: Tag, n: number) => Array.from({ length: n }, (_, i) => plusTage(von, i));
/** Ein mehrtägiger Termin steht an jedem seiner Tage. */
function jeTag(termine: Termin[]): Map<Tag, Termin[]> {
  const m = new Map<Tag, Termin[]>();
  for (const t of termine) { const ende = tagVon(new Date(Math.max(Date.parse(t.start), Date.parse(t.ende) - 1))); for (let d = tagVon(new Date(t.start)), n = 0; d <= ende && n < 60; d = plusTage(d, 1), n++) m.set(d, [...(m.get(d) ?? []), t]); }
  return m;
}
type Karten = Map<Tag, Termin[]>;

function Tageszelle({ tag, gewaehlt, heute, termine, onPress, blass, breite }: { tag: Tag; gewaehlt: boolean; heute: boolean; termine: Termin[]; onPress: () => void; blass?: boolean; breite: number }) {
  const f = useFarben(), land = useStore((s) => s.einstellungen.arbeitszeit.land), frei = feiertagName(tag, land), arten = [...new Set(termine.map((t) => t.art))].slice(0, 3);
  return (
    <Druck name={`${datumLang(tag)}, ${termine.length} Termine${frei ? `, ${frei}` : ''}`} gewaehlt={gewaehlt} hit={0} onPress={onPress} style={{ width: breite, height: 46, alignItems: 'center', opacity: blass ? 0.4 : 1 }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: gewaehlt ? f.akzent : 'transparent', borderWidth: heute && !gewaehlt ? 1.5 : 0, borderColor: f.akzent }}><T s={gewaehlt || heute ? 'stark' : 'mittel'} ton={gewaehlt ? 'aufAkzent' : frei ? 'schlecht' : 'text'}>{Number(tag.slice(8))}</T></View>
      <View style={{ flexDirection: 'row', gap: 3, height: 6, marginTop: 3 }}>{arten.map((a) => <View key={a} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: TERMINFARBE[a] }} />)}</View>
    </Druck>
  );
}
function Raster({ tage, wahl, heute, karten, waehle, monat }: { tage: Tag[]; wahl: Tag; heute: Tag; karten: Karten; waehle: (t: Tag) => void; monat?: string }) {
  const m = useMass(), b = Math.floor((m.inhalt - 16) / 7);
  return <View style={{ alignItems: 'center' }}>
    <View style={{ flexDirection: 'row' }}>{TAGE_KURZ.map((t) => <View key={t} style={{ width: b, alignItems: 'center', paddingBottom: 6 }}><T g="winzig" s="fett" ton="leise">{t}</T></View>)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: b * 7 }}>{tage.map((t) => <Tageszelle key={t} tag={t} breite={b} gewaehlt={t === wahl} heute={t === heute} termine={karten.get(t) ?? []} onPress={() => waehle(t)} blass={!!monat && !t.startsWith(monat)} />)}</View>
  </View>;
}

function Tagesplan({ tag, termine, jetzt, oeffne }: { tag: Tag; termine: Termin[]; jetzt: Date; oeffne: (t: Termin) => void }) {
  const f = useFarben(), m = useMass(), ganz = termine.filter((t) => t.ganztag), beginn = vonBerlin(tag).getTime(), plan = spuren(termine.filter((t) => !t.ganztag), beginn);
  const von = Math.min(8, ...plan.map((p) => Math.floor(p.von / 60))), bis = Math.max(18, ...plan.map((p) => Math.ceil(p.bis / 60))), L = 46, B = m.inhalt - L, y = (min: number) => ((min - von * 60) / 60) * STUNDE;
  const nun = (jetzt.getTime() - beginn) / 60_000, da = nun >= von * 60 && nun <= bis * 60;
  return (
    <View style={{ gap: 8 }}>
      {ganz.map((t) => <TerminKarte key={t.id} t={t} onPress={() => oeffne(t)} />)}
      <View style={{ height: (bis - von) * STUNDE + 16, marginTop: 6 }}>
        {Array.from({ length: bis - von + 1 }, (_, i) => <View key={i} style={{ position: 'absolute', top: i * STUNDE, left: 0, right: 0, flexDirection: 'row' }}><T g="winzig" ton="matt" s="mittel" style={{ width: L - 8, marginTop: -8, textAlign: 'right' }}>{`${String(von + i).padStart(2, '0')}:00`}</T><View style={{ flex: 1, height: 1, marginLeft: 8, backgroundColor: f.linie }} /></View>)}
        {plan.map((p) => { const t = p.termin, c = TERMINFARBE[t.art], h = ((p.bis - p.von) / 60) * STUNDE - 3, b = B / p.spuren, A = TERMINART[t.art]; return (
          <Druck key={t.id} hit={0} tief={0.985} name={`${zeitspanne(t)} ${t.titel}`} onPress={() => oeffne(t)} style={{ position: 'absolute', top: y(p.von) + 1, left: L + b * p.spur, width: b - 4, height: h, borderRadius: 10, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: f.grund, opacity: t.erledigt ? 0.55 : 1 }}>
            <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c + (f.hell ? '2B' : '30') }}><View style={{ width: 4, backgroundColor: c }} />
              <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 8, justifyContent: h < 50 ? 'center' : 'flex-start', paddingTop: h < 50 ? 0 : 6 }}>
                <Reihe style={{ gap: 5 }}><A.Icon size={13} color={f.hell ? f.text : c} strokeWidth={2.2} /><T g="klein" s="fett" zeilen={1} style={{ flex: 1 }}>{t.titel}</T></Reihe>
                {h >= 50 && <T g="winzig" ton="leise" s="mittel" zeilen={1}>{[zeitspanne(t), t.firma].filter(Boolean).join(' · ')}</T>}
              </View>
            </View>
          </Druck>); })}
        {da && <View pointerEvents="none" accessibilityLabel={`Jetzt ${uhrzeit(jetzt)}`} style={{ position: 'absolute', top: y(nun) - 4, left: L - 4, right: 0, flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: f.schlecht }} /><View style={{ flex: 1, height: 1.5, backgroundColor: f.schlecht }} /></View>}
      </View>
    </View>
  );
}

export default function Kalender() {
  const f = useFarben(), router = useRouter(), jetzt = useJetzt(), heute = tagVon(jetzt), termine = useTermine(), karten = useMemo(() => jeTag(termine), [termine]);
  const iphone = useStore((s) => s.iphone), outlook = useStore((s) => s.outlook), zeit = useStore((s) => s.einstellungen.arbeitszeit), verbunden = !!(iphone.stand || outlook.stand), fehler = iphone.fehler ?? outlook.fehler;
  const [art, setzeArt] = useState<'tag' | 'woche' | 'monat'>('tag'), [tag, waehle] = useState(heute), { jahr, monat } = teile(tag), woche = spanne('woche', tag);
  const blaettern = (n: number) => { if (art === 'monat') waehle(`${monatPlus(tag, n)}-01`); else waehle(plusTage(tag, n * 7)); };
  const wisch = Gesture.Pan().runOnJS(true).activeOffsetX([-24, 24]).failOffsetY([-14, 14]).onEnd((e) => { if (Math.abs(e.translationX) > 50) blaettern(e.translationX < 0 ? 1 : -1); });
  const oeffne = (t: Termin) => router.push({ pathname: '/termin/[id]', params: { id: t.id } });
  const erster = spanne('woche', `${tag.slice(0, 7)}-01`).von, letzter = spanne('woche', spanne('monat', tag).bis).bis, monatstage: Tag[] = [];
  for (let t = erster; t <= letzter; t = plusTage(t, 1)) monatstage.push(t);
  const liste = (t: Tag) => { const l = karten.get(t) ?? []; return l.length ? l.map((x) => <TerminKarte key={x.id} t={x} onPress={() => oeffne(x)} />) : null; };
  const besonders = (t: Tag) => feiertagName(t, zeit.land) ?? (istUrlaub(t, zeit) ? 'Urlaub' : undefined);
  return (
    <Ansicht kopf={<>
      <Titelzeile titel={`${MONATE[monat - 1]}${jahr === teile(heute).jahr ? '' : ` ${jahr}`}`} rechts={<>{tag !== heute && <Druck onPress={() => waehle(heute)} name="Zu heute"><T s="fett" ton="akzentText">Heute</T></Druck>}<Rund Icon={CalendarPlus} name="Termin anlegen" onPress={() => router.push({ pathname: '/neu/termin', params: { tag } })} /></>} />
      <Segment wert={art} onWahl={setzeArt} werte={[{ wert: 'tag', name: 'Tag' }, { wert: 'woche', name: 'Woche' }, { wert: 'monat', name: 'Monat' }]} />
    </>}>
      {fehler ? <Karte onPress={() => void abgleichen()} name="Erneut laden" style={{ paddingVertical: 4 }}><Zeile Icon={CircleAlert} farbe={f.schlecht} titel="Kalender nicht aktuell" unter={fehler} rechts={<T g="klein" s="fett" ton="akzentText">Erneut</T>} /></Karte>
        : !verbunden && <Karte onPress={() => router.push('/einstellungen/schnittstellen')} name="Outlook verbinden" style={{ paddingVertical: 2 }}><Zeile Icon={Link2} titel="Outlook-Kalender verbinden" unter="Bisher nur Termine aus dieser App" pfeil /></Karte>}
      <GestureDetector gesture={wisch}>
        <View collapsable={false}><Karte style={{ paddingHorizontal: 8, paddingTop: 12, paddingBottom: 4 }}>
          <Raster tage={art === 'monat' ? monatstage : tageVon(woche.von, 7)} wahl={tag} heute={heute} karten={karten} waehle={waehle} monat={art === 'monat' ? tag.slice(0, 7) : undefined} />
        </Karte></View>
      </GestureDetector>
      <Reihe style={{ justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <View style={{ flex: 1 }}><T s="fett" g="kopf" zeilen={1}>{art === 'woche' ? `${Number(woche.von.slice(8))}.${Number(woche.von.slice(5, 7))}. bis ${Number(woche.bis.slice(8))}.${Number(woche.bis.slice(5, 7))}.` : datumLang(tag)}</T>{art !== 'woche' && besonders(tag) && <T g="klein" ton="schlecht">{besonders(tag)}</T>}</View>
        <Rund Icon={ChevronLeft} name={art === 'monat' ? 'Voriger Monat' : 'Vorige Woche'} onPress={() => blaettern(-1)} /><Rund Icon={ChevronRight} name={art === 'monat' ? 'Nächster Monat' : 'Nächste Woche'} onPress={() => blaettern(1)} />
      </Reihe>
      {art === 'tag' && <Tagesplan tag={tag} termine={karten.get(tag) ?? []} jetzt={jetzt} oeffne={oeffne} />}
      {art === 'woche' && tageVon(woche.von, 7).map((t) => (liste(t) || besonders(t)) && <View key={t} style={{ gap: 8 }}><Reihe style={{ paddingHorizontal: 4 }}><T g="klein" s="fett" ton={t === heute ? 'akzentText' : 'leise'}>{t === heute ? 'Heute' : datumLang(t)}</T>{besonders(t) && <T g="klein" ton="schlecht">{besonders(t)}</T>}</Reihe>{liste(t)}</View>)}
      {(art === 'monat' && !liste(tag)) || (art === 'woche' && !tageVon(woche.von, 7).some((t) => karten.get(t)?.length)) ? <Leer Icon={Sun} titel="Keine Termine" text={art === 'monat' ? 'An diesem Tag ist nichts eingetragen.' : 'In dieser Woche ist nichts eingetragen.'} /> : art === 'monat' ? <View style={{ gap: 8 }}>{liste(tag)}</View> : null}
    </Ansicht>
  );
}
