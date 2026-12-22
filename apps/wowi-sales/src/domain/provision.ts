export interface Stufe { ab: number; satz: number }
export interface Provisionsmodell {
  /** progressiv: jeder Satz gilt nur für den Umsatz in seiner Stufe. rueckwirkend: der erreichte Satz gilt für den gesamten Jahresumsatz. */
  modus: 'progressiv' | 'rueckwirkend';
  stufen: Stufe[];
}

export const MODELL_AUFTRAG: Provisionsmodell = { modus: 'progressiv', stufen: [{ ab: 0, satz: 6 }, { ab: 1_500_000, satz: 8 }] };
export const MODELL_DREI_STUFEN: Provisionsmodell = { modus: 'rueckwirkend', stufen: [{ ab: 0, satz: 6 }, { ab: 1_000_000, satz: 7 }, { ab: 1_500_000, satz: 8 }] };

const cent = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const sortiert = (m: Provisionsmodell) => [...m.stufen].sort((a, b) => a.ab - b.ab);

/** Fehlertext, wenn das Modell so nicht rechnen kann, sonst null. */
export function pruefeModell(m: Provisionsmodell): string | null {
  if (!m.stufen.length) return 'Mindestens eine Stufe ist nötig.';
  const s = sortiert(m);
  if (s[0]!.ab !== 0) return 'Die erste Stufe muss bei 0 € beginnen.';
  if (s.some((x) => !(x.satz >= 0 && x.satz <= 100))) return 'Sätze müssen zwischen 0 und 100 % liegen.';
  if (s.some((x, i) => i > 0 && x.ab === s[i - 1]!.ab)) return 'Zwei Stufen beginnen beim selben Umsatz.';
  return null;
}

export function satzBei(umsatz: number, m: Provisionsmodell): number {
  return sortiert(m).reduce((satz, s) => (umsatz >= s.ab ? s.satz : satz), sortiert(m)[0]?.satz ?? 0);
}

/** Provision auf den kumulierten Jahresumsatz. */
export function provisionAuf(umsatz: number, m: Provisionsmodell): number {
  if (umsatz <= 0) return 0;
  if (m.modus === 'rueckwirkend') return cent((umsatz * satzBei(umsatz, m)) / 100);
  const s = sortiert(m);
  return cent(s.reduce((summe, st, i) => summe + (Math.max(0, Math.min(umsatz, s[i + 1]?.ab ?? Infinity) - st.ab) * st.satz) / 100, 0));
}

/** Provision für zusätzlichen Umsatz, wenn im Jahr schon `bisher` erreicht ist. Enthält bei rückwirkender Staffel die Nachzahlung. */
export const provisionFuer = (bisher: number, zusatz: number, m: Provisionsmodell) => cent(provisionAuf(bisher + zusatz, m) - provisionAuf(bisher, m));

export function naechsteStufe(umsatz: number, m: Provisionsmodell) {
  const s = sortiert(m);
  const i = s.findIndex((x) => umsatz < x.ab);
  if (i < 0) return null;
  const ziel = s[i]!, start = s[i - 1]?.ab ?? 0;
  return { ziel, fehlt: ziel.ab - umsatz, anteil: (umsatz - start) / (ziel.ab - start) };
}

export interface RechnerEingabe { stromKwh: number; gasKwh: number; centProKwh: number; satz: number; laufzeitJahre: number; basis: 'jahr' | 'vertrag' }
export function rechne(e: RechnerEingabe) {
  const jahresumsatz = cent(((e.stromKwh + e.gasKwh) * e.centProKwh) / 100);
  const vertragswert = cent(jahresumsatz * e.laufzeitJahre);
  return { jahresumsatz, vertragswert, provision: cent(((e.basis === 'jahr' ? jahresumsatz : vertragswert) * e.satz) / 100) };
}
