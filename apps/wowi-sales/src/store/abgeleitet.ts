import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import type { Lage } from '@/domain/briefing';
import { gefaehrdet, priorisiert } from '@/domain/briefing';
import { begruessung, datumKurz } from '@/domain/format';
import { provisionsstand, umsatzIn, zielFuer } from '@/domain/kennzahlen';
import { zielstand } from '@/domain/status';
import { LEER, type Aufgabe, type Mail, type Termin } from '@/domain/typen';
import { spanne, stundeVon, tagVon, type Tag, type Zeitraum } from '@/domain/zeit';
import { useStore } from '.';

/** Aktuelle Zeit, alle 30 Sekunden und beim Zurückkehren in die App. */
export function useJetzt(): Date {
  const [jetzt, setze] = useState(() => new Date());
  useEffect(() => {
    const neu = () => setze(new Date());
    const uhr = setInterval(neu, 30_000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { neu(); useStore.getState().frischeDemo(); } });
    return () => { clearInterval(uhr); sub.remove(); };
  }, []);
  return jetzt;
}
export const useHeute = (): Tag => tagVon(useJetzt());

/** Ist ein echter Kalender verbunden, verschwinden die Demotermine. Echtes und Erfundenes mischt sich nie. */
export function useTermine(): Termin[] {
  const [termine, iphone, outlook] = useStore(useShallow((s) => [s.daten.termine, s.iphone, s.outlook]));
  return useMemo(() => {
    const verbunden = !!(iphone.stand || outlook.stand);
    return [...termine.filter((t) => !(verbunden && t.quelle === 'demo')), ...iphone.termine, ...outlook.termine].sort((a, b) => a.start.localeCompare(b.start));
  }, [termine, iphone, outlook]);
}
export function useMails(): Mail[] {
  const [mails, outlook] = useStore(useShallow((s) => [s.daten.mails, s.outlook]));
  return useMemo(() => [...(outlook.stand ? outlook.mails : mails)].sort((a, b) => b.zeit.localeCompare(a.zeit)), [mails, outlook]);
}
export function useAufgaben(): Aufgabe[] {
  const [aufgaben, outlook] = useStore(useShallow((s) => [s.daten.aufgaben, s.outlook]));
  return useMemo(() => [...aufgaben.filter((a) => !(outlook.stand && a.quelle === 'demo')), ...outlook.aufgaben], [aufgaben, outlook]);
}

export function useZielstand(art: Zeitraum) {
  const heute = useHeute();
  const [abschluesse, e] = useStore(useShallow((s) => [s.daten.abschluesse, s.einstellungen]));
  return useMemo(() => { const s = spanne(art, heute); return zielstand(umsatzIn(abschluesse, s), zielFuer(art, s, e.ziele, e.arbeitszeit), s, heute, e.arbeitszeit, e.status); }, [abschluesse, e, art, heute]);
}
export function useProvision() {
  const heute = useHeute();
  const [d, m] = useStore(useShallow((s) => [s.daten, s.einstellungen.provision]));
  return useMemo(() => provisionsstand(d.abschluesse, d.angebote, d.auszahlungen, m, heute), [d, m, heute]);
}

export function useLage(): Lage {
  const jetzt = useJetzt();
  const heute = tagVon(jetzt);
  const termine = useTermine(), aufgaben = useAufgaben(), monat = useZielstand('monat'), p = useProvision();
  const [d, e] = useStore(useShallow((s) => [s.daten, s.einstellungen]));
  return { gruss: begruessung(stundeVon(jetzt)), vorname: e.vorname, heute, termine, aufgaben, angebote: d.angebote, monat, tag: d.tagebuch[heute] ?? LEER, ziele: e.ziele, modell: e.provision, jahresumsatz: p.jahr.umsatz };
}

export interface Hinweis { id: string; art: 'warnung' | 'termin' | 'aufgabe'; titel: string; text: string; ziel: '/kalender' | '/aufgaben' | '/angebote' }
/** Hinweise hinter der Glocke: gefährdete Angebote, überfällige Aufgaben, Geburtstage. */
export function useHinweise(): Hinweis[] {
  const l = useLage();
  return [
    ...gefaehrdet(l.angebote, l.heute).map((g): Hinweis => ({ id: g.angebot.id, art: 'warnung', titel: g.angebot.firma, text: `Angebot gefährdet: ${g.grund}`, ziel: '/angebote' })),
    ...priorisiert(l.aufgaben, l.heute).filter((a) => a.faellig < l.heute).map((a): Hinweis => ({ id: a.id, art: 'aufgabe', titel: a.titel, text: `Überfällig seit ${datumKurz(a.faellig)}`, ziel: '/aufgaben' })),
    ...l.termine.filter((t) => t.art === 'geburtstag' && tagVon(new Date(t.start)) === l.heute).map((t): Hinweis => ({ id: t.id, art: 'termin', titel: t.titel, text: 'Heute', ziel: '/kalender' })),
  ];
}
