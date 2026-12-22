import { useRouter } from 'expo-router';
import { Bell, CalendarCheck, ChevronRight, Eye, EyeOff, Flame, Inbox, ListChecks, Sparkles } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { priorisiert } from '@/domain/briefing';
import { begruessung, countdown, euroKurz, prozent, relativ } from '@/domain/format';
import { serie } from '@/domain/motivation';
import { LEER } from '@/domain/typen';
import { stundeVon, tagVon, uhrzeit } from '@/domain/zeit';
import { haptik, links } from '@/services/geraet';
import { useStore } from '@/store';
import { useAufgaben, useHinweise, useJetzt, useMails, useTermine, useZielstand } from '@/store/abgeleitet';
import { Avatar } from '@/ui/avatar';
import { Ansicht, Balken, Demo, Druck, Karte, Leer, Reihe, Rund, Segment, T, Trenner, useBetrag } from '@/ui/basis';
import { abfahrt, AufgabenZeile, TERMINART, TerminAktion } from '@/ui/bausteine';
import { Ring } from '@/ui/diagramme';
import { Logo } from '@/ui/logo';
import { MARKE, TERMINFARBE, useFarben, useMass } from '@/ui/thema';

function Zielkarte() {
  const f = useFarben(), m = useMass(), betrag = useBetrag(), setze = useStore((s) => s.setze), verborgen = useStore((s) => s.einstellungen.verborgen);
  const [art, wahl] = useState<'monat' | 'quartal' | 'jahr'>('monat');
  const z = useZielstand(art), ring = m.eng ? 108 : 116;
  const davor = useRef<string | undefined>(undefined);
  useEffect(() => { if (davor.current && z.stufe && davor.current !== `${art}${z.stufe.name}` && davor.current.startsWith(art)) haptik.erfolg(); davor.current = `${art}${z.stufe?.name ?? ''}`; }, [z.stufe, art]);
  const farbe = z.stufe?.farbe ?? f.matt;
  return (
    <Karte style={{ gap: 10, padding: 12 }}>
      <Reihe>
        <View style={{ flex: 1 }}><Segment klein wert={art} onWahl={wahl} werte={[{ wert: 'monat', name: 'Monat' }, { wert: 'quartal', name: 'Quartal' }, { wert: 'jahr', name: 'Jahr' }]} /></View>
        <Druck name={verborgen ? 'Beträge zeigen' : 'Beträge ausblenden'} hit={8} onPress={() => setze({ verborgen: !verborgen })} style={{ width: 34, height: 32, alignItems: 'center', justifyContent: 'center' }}>{verborgen ? <EyeOff size={19} color={f.leise} /> : <Eye size={19} color={f.leise} />}</Druck>
      </Reihe>
      <Reihe style={{ gap: 16 }}>
        <Ring anteil={z.erreicht} groesse={ring} staerke={12} name="Zielerreichung">
          <T s="stark" g={z.erreicht >= 0.995 || m.eng ? 'titel' : 'gross'} passend style={{ maxWidth: ring - 28 }}>{prozent(z.erreicht)}</T><T g="winzig" s="mittel" ton="leise">vom Ziel</T>
        </Ring>
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <View><T g="titel" s="stark" passend>{betrag(z.ist)}</T><T g="klein" ton="leise" zeilen={1}>Ziel {betrag(z.ziel, euroKurz)}</T></View>
          <View><T s="fett" ton={z.fehlt ? 'text' : 'gut'} passend>{z.fehlt ? `${betrag(z.fehlt)} fehlen` : 'Ziel erreicht'}</T>{z.fehlt > 0 && z.proTag !== null && <T g="klein" ton="leise" zeilen={1}>{betrag(z.proTag, euroKurz)} pro Arbeitstag</T>}</View>
        </View>
      </Reihe>
      <Reihe style={{ gap: 11, borderRadius: 16, borderCurve: 'continuous', paddingVertical: 7, paddingHorizontal: 10, backgroundColor: farbe + (f.hell ? '1C' : '20'), borderWidth: StyleSheet.hairlineWidth, borderColor: farbe + '66' }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: farbe + '33', boxShadow: `0px 0px 14px ${farbe}55` }}><T style={{ fontSize: 23, lineHeight: 30 }}>{z.stufe?.emoji ?? '🏁'}</T></View>
        <View style={{ flex: 1, minWidth: 0 }}><T s="stark" zeilen={1}>{z.stufe?.name ?? 'Startklar'}</T><T g="klein" ton="leise" zeilen={1}>{z.stufe?.text ?? 'Der erste Arbeitstag läuft.'}</T></View>
        {z.tempo !== null && <View style={{ alignItems: 'flex-end' }}><T s="stark" g="kopf">{prozent(z.tempo)}</T><T g="winzig" ton="leise" s="mittel">vom Soll bis heute</T></View>}
      </Reihe>
    </Karte>
  );
}

function NaechsterTermin() {
  const f = useFarben(), router = useRouter(), jetzt = useJetzt(), heute = tagVon(jetzt);
  const t = useTermine().find((x) => !x.ganztag && !x.erledigt && Date.parse(x.ende) > jetzt.getTime());
  if (!t) return <Karte onPress={() => router.push('/neu/termin')} name="Termin anlegen"><Reihe style={{ gap: 12 }}><CalendarCheck size={22} color={f.leise} /><View style={{ flex: 1 }}><T s="fett">Kein Termin geplant</T><T g="klein" ton="leise">Tippen, um einen anzulegen</T></View><ChevronRight size={18} color={f.matt} /></Reihe></Karte>;
  const los = abfahrt(t), tag = tagVon(new Date(t.start)), rest = Date.parse(t.start) - jetzt.getTime(), art = TERMINART[t.art];
  return (
    <Karte onPress={() => router.push({ pathname: '/termin/[id]', params: { id: t.id } })} name={`Nächster Termin ${t.titel}`} style={{ paddingVertical: 10 }}>
      <Reihe style={{ gap: 12 }}>
        <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: TERMINFARBE[t.art] }} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T g="klein" s="fett" ton="akzentText" zeilen={1}>{tag === heute ? '' : `${relativ(tag, heute)} `}{uhrzeit(new Date(t.start))} · {countdown(rest)}</T>
          <T s="stark" zeilen={1} style={{ fontSize: 16 }}>{t.firma ?? t.titel}</T>
          <T g="klein" ton="leise" zeilen={1}>{[t.person ?? (t.firma ? t.titel : art.name), los && los > jetzt ? `Abfahrt ${uhrzeit(los)}` : null].filter(Boolean).join(' · ')}{los && los <= jetzt && rest > 0 ? <T g="klein" s="fett" ton="schlecht"> · Abfahrt war {uhrzeit(los)}</T> : null}</T>
        </View>
        <TerminAktion t={t} />
      </Reihe>
    </Karte>
  );
}

function Kopfzeile({ titel, zahl, mehr, onPress }: { titel: string; zahl?: number; mehr: string; onPress: () => void }) {
  return <Reihe style={{ justifyContent: 'space-between', minHeight: 26 }}><Reihe><T s="stark">{titel}</T>{!!zahl && <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: MARKE.orange, alignItems: 'center', justifyContent: 'center' }}><T g="winzig" s="stark" ton="aufAkzent">{zahl}</T></View>}</Reihe><Druck onPress={onPress} name={`${titel}: ${mehr}`} rolle="link" hit={12}><T g="klein" s="fett" ton="akzentText">{mehr}</T></Druck></Reihe>;
}

export default function Home() {
  const f = useFarben(), router = useRouter(), jetzt = useJetzt(), heute = tagVon(jetzt), hinweise = useHinweise(), gelesen = useStore((s) => s.hinweiseGelesen);
  const e = useStore((s) => s.einstellungen), tagebuch = useStore((s) => s.daten.tagebuch), lies = useStore((s) => s.liesMail), offen = priorisiert(useAufgaben(), heute), mails = useMails();
  const tag = tagebuch[heute] ?? LEER, lauf = serie(tagebuch, e.ziele.tagUnternehmen, e.arbeitszeit, heute);
  return (
    <Ansicht kopf={<>
      <Reihe style={{ minHeight: 48, justifyContent: 'space-between' }}>
        <Reihe style={{ gap: 11, flex: 1 }}><Avatar groesse={44} onPress={() => router.push('/profil')} /><View style={{ flex: 1, minWidth: 0 }}><Reihe style={{ marginBottom: 3 }}><Logo hoehe={24} /><Demo /></Reihe><T g="kopf" s="stark" kopf passend>{begruessung(stundeVon(jetzt))}, {e.vorname}!</T></View></Reihe>
        <Reihe><Rund Icon={Sparkles} name="Assistent öffnen" farbe={f.akzentText} onPress={() => router.push('/assistent')} /><Rund Icon={Bell} name={`Hinweise, ${hinweise.length}`} punkt={hinweise.length > 0 && gelesen?.slice(0, 10) !== jetzt.toISOString().slice(0, 10)} onPress={() => router.push('/hinweise')} /></Reihe>
      </Reihe>
    </>}>
      <Zielkarte />
      <NaechsterTermin />
      <Karte style={{ paddingVertical: 8, gap: 0 }}>
        <Kopfzeile titel="Aufgaben" zahl={offen.length} mehr="Alle anzeigen" onPress={() => router.push('/aufgaben')} />
        {offen.length ? offen.slice(0, 3).map((a) => <AufgabenZeile key={a.id} a={a} heute={heute} kompakt />) : <Reihe style={{ minHeight: 38 }}><ListChecks size={19} color={f.gut} /><T ton="leise">Für heute ist alles erledigt.</T></Reihe>}
      </Karte>
      <Karte style={{ paddingVertical: 8, gap: 0 }}>
        <Kopfzeile titel="Posteingang" zahl={mails.filter((m) => !m.gelesen).length} mehr="Outlook öffnen" onPress={() => links.outlook()} />
        {mails.length ? mails.slice(0, 2).map((m, i) => (
          <View key={m.id}>{i > 0 && <Trenner />}
            <Druck hit={0} tief={0.985} name={`E-Mail von ${m.von}: ${m.betreff}`} onPress={() => { if (m.quelle === 'demo') lies(m.id); void links.outlook(m.link); }} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View accessibilityLabel={m.gelesen ? undefined : 'Ungelesen'} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.gelesen ? 'transparent' : f.akzent }} />
              <View style={{ flex: 1, minWidth: 0 }}><T s={m.gelesen ? 'mittel' : 'stark'} g="klein" zeilen={1}>{m.von}</T><T g="klein" ton="leise" zeilen={1}>{m.betreff}</T></View>
              <T g="winzig" ton="leise" s="mittel">{tagVon(new Date(m.zeit)) === heute ? uhrzeit(new Date(m.zeit)) : relativ(tagVon(new Date(m.zeit)), heute)}</T>
            </Druck>
          </View>
        )) : <Leer Icon={Inbox} titel="Kein Postfach verbunden" text="Verbinde Outlook, um deine letzten E-Mails zu sehen." knopf="Verbinden" onPress={() => router.push('/einstellungen/schnittstellen')} />}
      </Karte>
      <Karte onPress={() => router.push('/neu/tag')} name="Tagesfortschritt erfassen" style={{ gap: 10 }}>
        <Reihe style={{ justifyContent: 'space-between' }}><T s="stark">Tagesfortschritt</T><Reihe style={{ gap: 5 }}><Flame size={16} color={lauf.aktuell ? f.akzent : f.matt} /><T g="klein" s="fett" ton={lauf.aktuell ? 'text' : 'leise'}>{lauf.aktuell === 1 ? '1 Tag' : `${lauf.aktuell} Tage`} in Serie</T></Reihe></Reihe>
        <View style={{ gap: 6 }}><Reihe style={{ justifyContent: 'space-between' }}><T g="klein" ton="leise">Kontaktierte Unternehmen</T><T g="klein" s="fett">{tag.unternehmen} von {e.ziele.tagUnternehmen}</T></Reihe><Balken anteil={tag.unternehmen / Math.max(1, e.ziele.tagUnternehmen)} name="Kontaktierte Unternehmen" farbe={tag.unternehmen >= e.ziele.tagUnternehmen ? f.gut : undefined} /></View>
        <Reihe style={{ gap: 12 }}>{([['Entscheider', tag.entscheider, e.ziele.tagEntscheider], ['Termine', tag.vereinbart, e.ziele.tagTermine]] as const).map(([n, w, z]) => <View key={n} style={{ flex: 1, gap: 6 }}><Reihe style={{ justifyContent: 'space-between' }}><T g="klein" ton="leise">{n}</T><T g="klein" s="fett">{w} von {z}</T></Reihe><Balken hoehe={5} anteil={w / Math.max(1, z)} name={n} farbe={w >= z ? f.gut : f.petrol} /></View>)}</Reihe>
      </Karte>
    </Ansicht>
  );
}
