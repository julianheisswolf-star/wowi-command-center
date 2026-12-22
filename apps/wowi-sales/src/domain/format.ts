import { abstand, MONATE, MONATE_KURZ, TAGE, TAGE_KURZ, teile, wochentag, type Tag } from './zeit';

const NBSP = '\u00a0';

export function zahl(n: number, stellen = 0): string {
  if (!Number.isFinite(n)) return '–';
  const fest = Math.abs(n).toFixed(stellen);
  const [ganz, rest] = fest.split('.') as [string, string?];
  const mitPunkten = ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const minus = n < 0 && Number(fest) !== 0 ? '−' : '';
  return minus + mitPunkten + (rest ? `,${rest}` : '');
}
export const euro = (n: number, stellen = 0) => `${zahl(n, stellen)}${NBSP}€`;
export function euroKurz(n: number): string {
  const a = Math.abs(n);
  if (a >= 999_500) return `${zahl(n / 1_000_000, 2).replace(/,?0+$/, '')}${NBSP}Mio.${NBSP}€`;
  if (a >= 10_000) return `${zahl(n / 1000)}${NBSP}Tsd.${NBSP}€`;
  return euro(n);
}
/** Achsenbeschriftung, ohne Einheit im Wort: 120k, 1,2M */
export const achse = (n: number) => (Math.abs(n) >= 1_000_000 ? `${zahl(n / 1_000_000, 1).replace(/,0$/, '')}M` : Math.abs(n) >= 1000 ? `${zahl(n / 1000)}k` : zahl(n));
export const prozent = (anteil: number, stellen = 0) => `${zahl(anteil * 100, stellen)}${NBSP}%`;
export const satz = (p: number) => `${zahl(p, Number.isInteger(p) ? 0 : 1)}${NBSP}%`;
export const vorzeichen = (n: number, f: (n: number) => string) => (n > 0 ? '+' : '') + f(n);

/** Liest deutsche Eingaben: "1.250,50", "1250.5", "10.000.000". Leer oder ungültig ergibt null. */
export function liesZahl(text: string): number | null {
  let s = text.replace(/[\s€%\u00a0]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^-?\d*\.?\d+$|^-?\d+\.$/.test(s) ? Number(s) : null;
}

export const datum = (t: Tag) => { const d = teile(t); return `${String(d.tag).padStart(2, '0')}.${String(d.monat).padStart(2, '0')}.${d.jahr}`; };
export const datumKurz = (t: Tag) => { const d = teile(t); return `${TAGE_KURZ[wochentag(t) - 1]}, ${d.tag}. ${MONATE_KURZ[d.monat - 1]}`; };
export const datumLang = (t: Tag) => { const d = teile(t); return `${TAGE[wochentag(t) - 1]}, ${d.tag}. ${MONATE[d.monat - 1]}`; };
export const monatName = (m: string) => { const [j, mo] = m.split('-').map(Number) as [number, number]; return `${MONATE[mo - 1]} ${j}`; };
export function relativ(t: Tag, heute: Tag): string {
  const n = abstand(heute, t);
  return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n === -1 ? 'Gestern' : datumKurz(t);
}
export function countdown(ms: number): string {
  if (ms <= 0) return 'läuft';
  const min = Math.ceil(ms / 60_000);
  if (min < 60) return `in ${min} Min.`;
  const h = Math.floor(min / 60);
  if (h < 24) return min % 60 ? `in ${h} Std. ${min % 60} Min.` : `in ${h} Std.`;
  const t = Math.round(h / 24);
  return t === 1 ? 'in 1 Tag' : `in ${t} Tagen`;
}
export const begruessung = (stunde: number) => (stunde < 5 ? 'Gute Nacht' : stunde < 11 ? 'Guten Morgen' : stunde < 18 ? 'Guten Tag' : 'Guten Abend');
