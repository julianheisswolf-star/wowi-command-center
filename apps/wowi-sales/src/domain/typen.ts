import type { Arbeitszeit } from './arbeitstage';
import type { Provisionsmodell } from './provision';
import type { StatusStufe } from './status';
import type { Tag } from './zeit';

/** Woher ein Datensatz stammt. HubSpot führt: Datensätze von dort werden in der App nicht bearbeitet. */
export type Quelle = 'demo' | 'lokal' | 'hubspot' | 'outlook' | 'iphone';

export interface Abschluss {
  id: string; quelle: Quelle; tag: Tag; firma: string; sparte: 'Strom' | 'Gas' | 'Strom + Gas';
  /** Provisionsfähiger Umsatz in Euro */
  umsatz: number; laufzeitJahre?: number;
}
export interface Angebot {
  id: string; quelle: Quelle; erstellt: Tag; firma: string; umsatz: number;
  /** 0 bis 1 */
  chance: number; entscheidungBis?: Tag; letzterKontakt: Tag;
}
export interface Auszahlung { id: string; tag: Tag; /** Monat, für den gezahlt wurde: JJJJ-MM */ monat: string; betrag: number }

export interface Tageswerte {
  anrufe: number; unternehmen: number; entscheider: number; vereinbart: number; durchgefuehrt: number; angebote: number; verloren: number;
}
export const LEER: Tageswerte = { anrufe: 0, unternehmen: 0, entscheider: 0, vereinbart: 0, durchgefuehrt: 0, angebote: 0, verloren: 0 };

export type Terminart = 'kunde' | 'aussen' | 'rueckruf' | 'wiedervorlage' | 'erinnerung' | 'geburtstag' | 'sonstig';
export interface Termin {
  id: string; quelle: Quelle; art: Terminart; titel: string; firma?: string; person?: string;
  /** ISO-Zeitpunkte */
  start: string; ende: string; ganztag?: boolean;
  ort?: string; teams?: string; telefon?: string; fahrzeitMin?: number; notiz?: string; erledigt?: boolean;
}
export type Prio = 'hoch' | 'mittel' | 'niedrig';
export interface Aufgabe { id: string; quelle: Quelle; titel: string; firma?: string; prio: Prio; faellig: Tag; erledigtAm?: Tag; notiz?: string }
export interface Mail { id: string; quelle: Quelle; von: string; betreff: string; vorschau?: string; zeit: string; gelesen: boolean; link?: string }

export type Ergebnis = 'nicht-erreicht' | 'zentrale' | 'entscheider' | 'termin' | 'kein-interesse';
export interface Gespraech { id: string; quelle: Quelle; zeit: string; firma: string; person?: string; ergebnis: Ergebnis; notiz?: string }
export interface Memo { id: string; zeit: string; uri: string; sekunden: number; titel: string }
export interface Dokument { id: string; zeit: string; uri: string; titel: string; seiten: number }

export interface Ziele {
  monat: number; quartal: number; jahr: number;
  tagUnternehmen: number; tagEntscheider: number; tagTermine: number;
}
export interface Einstellungen {
  name: string; vorname: string; position: string; firma: string; bild?: string;
  ziele: Ziele; provision: Provisionsmodell; arbeitszeit: Arbeitszeit; status: StatusStufe[];
  design: 'dunkel' | 'hell' | 'system'; haptik: boolean; verborgen: boolean; sperre: boolean;
  erinnerungen: { termine: boolean; vorlaufMin: number; tagesstart: boolean };
  graph: { mandant: string; clientId: string };
  iphoneKalender: string[];
}
