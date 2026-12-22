import { plusTage, tagAus, teile, wochentag, type Spanne, type Tag } from './zeit';

export const LAENDER = {
  BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen',
} as const;
export type Land = keyof typeof LAENDER;

/** Ostersonntag nach der Gaußschen Formel (Variante Meeus/Jones/Butcher). */
export function ostern(j: number): Tag {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return tagAus(j, Math.floor(n / 31), (n % 31) + 1);
}

const cache = new Map<string, Record<Tag, string>>();

/** Gesetzliche, landesweit geltende Feiertage. Mariä Himmelfahrt gilt in Bayern für Gemeinden mit katholischer Mehrheit und ist hier enthalten. */
export function feiertage(jahr: number, land: Land): Record<Tag, string> {
  const key = `${jahr}${land}`;
  const da = cache.get(key);
  if (da) return da;
  const o = ostern(jahr);
  const f: Record<Tag, string> = {};
  const dazu = (tag: Tag, name: string, laender?: string) => { if (!laender || laender.split(' ').includes(land)) f[tag] = name; };
  dazu(`${jahr}-01-01`, 'Neujahr');
  dazu(`${jahr}-01-06`, 'Heilige Drei Könige', 'BW BY ST');
  dazu(`${jahr}-03-08`, 'Frauentag', jahr >= 2023 ? 'BE MV' : 'BE');
  dazu(plusTage(o, -2), 'Karfreitag');
  dazu(o, 'Ostersonntag', 'BB');
  dazu(plusTage(o, 1), 'Ostermontag');
  dazu(`${jahr}-05-01`, 'Tag der Arbeit');
  dazu(plusTage(o, 39), 'Christi Himmelfahrt');
  dazu(plusTage(o, 49), 'Pfingstsonntag', 'BB');
  dazu(plusTage(o, 50), 'Pfingstmontag');
  dazu(plusTage(o, 60), 'Fronleichnam', 'BW BY HE NW RP SL');
  dazu(`${jahr}-08-15`, 'Mariä Himmelfahrt', 'BY SL');
  dazu(`${jahr}-09-20`, 'Weltkindertag', 'TH');
  dazu(`${jahr}-10-03`, 'Tag der Deutschen Einheit');
  dazu(`${jahr}-10-31`, 'Reformationstag', 'BB HB HH MV NI SN ST SH TH');
  dazu(`${jahr}-11-01`, 'Allerheiligen', 'BW BY NW RP SL');
  if (land === 'SN') { const n = wochentag(`${jahr}-11-23`); dazu(plusTage(`${jahr}-11-23`, n > 3 ? 3 - n : -4 - n), 'Buß- und Bettag'); }
  dazu(`${jahr}-12-25`, '1. Weihnachtstag');
  dazu(`${jahr}-12-26`, '2. Weihnachtstag');
  cache.set(key, f);
  return f;
}

export interface Arbeitszeit {
  /** 1 = Montag … 7 = Sonntag */
  tage: number[];
  von: string;
  bis: string;
  land: Land;
  urlaub: { id: string; von: Tag; bis: Tag }[];
  /** Heiligabend und Silvester sind keine gesetzlichen Feiertage, in vielen Firmen aber frei. */
  heiligabendFrei: boolean;
}

export const feiertagName = (t: Tag, land: Land): string | undefined => feiertage(teile(t).jahr, land)[t];
export const istUrlaub = (t: Tag, a: Arbeitszeit) => a.urlaub.some((u) => t >= u.von && t <= u.bis);
export function istArbeitstag(t: Tag, a: Arbeitszeit): boolean {
  if (!a.tage.includes(wochentag(t))) return false;
  if (feiertagName(t, a.land)) return false;
  if (a.heiligabendFrei && /-12-(24|31)$/.test(t)) return false;
  return !istUrlaub(t, a);
}
export function arbeitstage({ von, bis }: Spanne, a: Arbeitszeit): Tag[] {
  const liste: Tag[] = [];
  for (let t = von; t <= bis; t = plusTage(t, 1)) if (istArbeitstag(t, a)) liste.push(t);
  return liste;
}
