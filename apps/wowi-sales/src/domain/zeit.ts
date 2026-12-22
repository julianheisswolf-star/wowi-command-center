/**
 * Zeitrechnung für Europe/Berlin ohne Intl-Abhängigkeit.
 * Ein Tag ist immer ein Schlüssel "JJJJ-MM-TT" in deutscher Zeit, auch wenn das iPhone im Ausland ist.
 */
export type Tag = string;

const MIN = 60_000;
const TAG_MS = 86_400_000;
const zz = (n: number) => String(n).padStart(2, '0');

const letzterSonntag = (jahr: number, monat: number) => {
  const d = new Date(Date.UTC(jahr, monat, 0));
  return d.getUTCDate() - d.getUTCDay();
};

/** Versatz zu UTC in Minuten: Sommerzeit gilt vom letzten Sonntag im März bis zum letzten im Oktober, jeweils 1 Uhr UTC. */
export function berlinVersatz(ms: number): number {
  const jahr = new Date(ms).getUTCFullYear();
  const start = Date.UTC(jahr, 2, letzterSonntag(jahr, 3), 1);
  const ende = Date.UTC(jahr, 9, letzterSonntag(jahr, 10), 1);
  return ms >= start && ms < ende ? 120 : 60;
}

const wand = (d: Date) => new Date(d.getTime() + berlinVersatz(d.getTime()) * MIN);

export const tagVon = (d: Date): Tag => wand(d).toISOString().slice(0, 10);
export const uhrzeit = (d: Date): string => wand(d).toISOString().slice(11, 16);
export const stundeVon = (d: Date): number => wand(d).getUTCHours() + wand(d).getUTCMinutes() / 60;

export function vonBerlin(tag: Tag, zeit = '00:00'): Date {
  const utc = Date.parse(`${tag}T${zeit}:00Z`);
  // Zweimal rechnen, damit die Stunde um die Zeitumstellung stimmt.
  const erst = utc - berlinVersatz(utc) * MIN;
  return new Date(utc - berlinVersatz(erst) * MIN);
}

export const teile = (tag: Tag) => {
  const [jahr, monat, t] = tag.split('-').map(Number) as [number, number, number];
  return { jahr, monat, tag: t };
};
export const tagAus = (jahr: number, monat: number, tag: number): Tag => {
  const d = new Date(Date.UTC(jahr, monat - 1, tag));
  return `${d.getUTCFullYear()}-${zz(d.getUTCMonth() + 1)}-${zz(d.getUTCDate())}`;
};
export const plusTage = (tag: Tag, n: number): Tag => new Date(Date.parse(`${tag}T00:00:00Z`) + n * TAG_MS).toISOString().slice(0, 10);
export const abstand = (von: Tag, bis: Tag): number => Math.round((Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${von}T00:00:00Z`)) / TAG_MS);
/** 1 = Montag … 7 = Sonntag */
export const wochentag = (tag: Tag): number => new Date(`${tag}T00:00:00Z`).getUTCDay() || 7;

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const MONATE_KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const TAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export interface Spanne { von: Tag; bis: Tag }
export type Zeitraum = 'tag' | 'woche' | 'monat' | 'quartal' | 'jahr';

export function spanne(art: Zeitraum, tag: Tag): Spanne {
  const { jahr, monat } = teile(tag);
  switch (art) {
    case 'tag': return { von: tag, bis: tag };
    case 'woche': { const von = plusTage(tag, 1 - wochentag(tag)); return { von, bis: plusTage(von, 6) }; }
    case 'monat': return { von: tagAus(jahr, monat, 1), bis: tagAus(jahr, monat + 1, 0) };
    case 'quartal': { const m = Math.floor((monat - 1) / 3) * 3 + 1; return { von: tagAus(jahr, m, 1), bis: tagAus(jahr, m + 3, 0) }; }
    case 'jahr': return { von: `${jahr}-01-01`, bis: `${jahr}-12-31` };
  }
}
export const inSpanne = (tag: Tag, s: Spanne) => tag >= s.von && tag <= s.bis;

export function vorherige(art: Zeitraum | 'frei', s: Spanne): Spanne {
  if (art === 'frei') { const n = abstand(s.von, s.bis) + 1; return { von: plusTage(s.von, -n), bis: plusTage(s.von, -1) }; }
  return spanne(art, plusTage(s.von, -1));
}

export const gleicherMonat = (a: Tag, b: Tag) => a.slice(0, 7) === b.slice(0, 7);
/** Monatsschlüssel "JJJJ-MM", um n Monate verschoben. */
export const monatPlus = (tag: Tag, n: number): string => { const { jahr, monat } = teile(tag); return tagAus(jahr, monat + n, 1).slice(0, 7); };
