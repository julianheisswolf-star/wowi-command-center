import { c2, jahresSt, laufend, parFor, soli, type Optionen, type Parameter } from './lohnsteuer';

/** Monatsindex: jahr * 12 + monat (0..11) */
export const mi = (jahr: number, monat0: number) => jahr * 12 + monat0;
export const miAusText = (s: string) => { const [y, m] = s.split('-').map(Number); return mi(y, m - 1); };

export interface Vertrag { k: string; voc: number; lz: number; /** Abschlussmonat YYYY-MM */ ab: string }
export interface Einstellungen extends Optionen {
  /** Eintrittsdatum YYYY-MM-DD */
  start: string;
  ver: Vertrag[];
}

export const FIX_PROBEZEIT = 4000;
export const FIX_DANACH = 4500;

/** 4.000 € bis Ende der 6-monatigen Probezeit, danach 4.500 € ab dem ersten vollen Monat */
export function fixFuer(k: number, e: Einstellungen): number {
  if (!e.start) return FIX_PROBEZEIT;
  const [y, m, d] = e.start.split('-').map(Number);
  return k >= mi(y, m - 1) + 6 + (d > 1 ? 1 : 0) ? FIX_DANACH : FIX_PROBEZEIT;
}

/** Provisionssatz auf den gesamten kumulierten Jahres-VoC */
export const satz = (voc: number) => (voc >= 1_500_001 ? 0.08 : voc >= 1_000_001 ? 0.07 : 0.06);
export const anspruch = (voc: number) => voc * satz(voc);

/** VoC aller Abschlüsse im Kalenderjahr bis einschließlich Monat k */
export const vocBis = (jahr: number, k: number, e: Einstellungen) =>
  e.ver.filter((v) => +v.ab.slice(0, 4) === jahr && miAusText(v.ab) <= k).reduce((a, v) => a + v.voc, 0);

export const vocJahr = (jahr: number, e: Einstellungen) => vocBis(jahr, mi(jahr, 11), e);

/**
 * Provisionsauszahlung im Monat k: alle im Vormonat erwirtschafteten Provisionen für die ganze Laufzeit.
 * Überschreitet der Jahres-VoC eine Stufe, wird der höhere Satz auf den gesamten Jahres-VoC nachgezahlt (Annahme).
 */
export function provisionFuer(k: number, e: Einstellungen): number {
  const m = k - 1, jahr = Math.floor(m / 12);
  return anspruch(vocBis(jahr, m, e)) - anspruch(vocBis(jahr, m - 1, e));
}

export interface Monatsabrechnung {
  fix: number; prov: number; b: number;
  lst: number; solz: number; kist: number; kv: number; pv: number; rv: number; av: number;
  st: number; sv: number; net: number; pst: number; psv: number; P: Parameter;
}

const startMi = (e: Einstellungen, fallback: number) => (e.start ? miAusText(e.start.slice(0, 7)) : fallback);

/** Fixgehalt als laufender Bezug, Provision als sonstiger Bezug (Jahreslohnsteuer-Methode, anteilige BBG) */
export function abrechnungMonat(k: number, e: Einstellungen): Monatsabrechnung {
  const jahr = Math.floor(k / 12), P = parFor(jahr), j0 = jahr * 12, s0 = Math.max(j0, startMi(e, j0));
  const fix = fixFuer(k, e), prov = provisionFuer(k, e), L = laufend(fix, jahr, e);
  const r: Monatsabrechnung = { ...L, fix, prov, b: fix + prov, net: 0, pst: 0, psv: 0 };
  if (prov > 0) {
    let jal = 0, vorher = 0, svBasis = fix;
    for (let j = s0; j < j0 + 12; j++) jal += fixFuer(j, e);
    for (let j = s0; j < k; j++) { const p = provisionFuer(j, e); vorher += p; svBasis += fixFuer(j, e) + p; }
    const mon = k - s0 + 1;
    const a = jahresSt(jal + vorher, P, e), b = jahresSt(jal + vorher + prov, P, e);
    const plst = b.st - a.st, psolz = soli(b.jbmg, P) - soli(a.jbmg, P), pkist = (b.jbmg - a.jbmg) * e.kist / 100;
    const kvR = Math.max(0, Math.min(prov, (P.bbgkv / 12) * mon - svBasis));
    const rvR = Math.max(0, Math.min(prov, (P.bbgrv / 12) * mon - svBasis));
    const pkv = kvR * (0.073 + e.kvz / 200), ppv = kvR * (0.018 + (e.kind ? 0 : P.pvKl));
    const prv = rvR * 0.093, pav = rvR * 0.013;
    Object.assign(r, {
      lst: c2(L.lst + plst), solz: c2(L.solz + psolz), kist: c2(L.kist + pkist),
      kv: c2(L.kv + pkv), pv: c2(L.pv + ppv), rv: c2(L.rv + prv), av: c2(L.av + pav),
      pst: c2(plst + psolz + pkist), psv: c2(pkv + ppv + prv + pav),
    });
    r.st = c2(r.lst + r.solz + r.kist); r.sv = c2(r.kv + r.pv + r.rv + r.av);
  }
  r.net = c2(r.b - r.st - r.sv);
  return r;
}

/** Netto-Schätzung einer zusätzlichen Einmalprovision auf Basis des aktuellen Monatsbruttos */
export function nettoZusatz(extra: number, monatsBrutto: number, jahr: number, o: Optionen): number {
  const P = parFor(jahr), base = monatsBrutto * 12, s1 = jahresSt(base, P, o), s2 = jahresSt(base + extra, P, o);
  const st = s2.st - s1.st + (soli(s2.jbmg, P) - soli(s1.jbmg, P)) + ((s2.jbmg - s1.jbmg) * o.kist) / 100;
  const sv = Math.max(0, Math.min(extra, P.bbgkv - base)) * (0.073 + o.kvz / 200 + 0.018 + (o.kind ? 0 : P.pvKl))
    + Math.max(0, Math.min(extra, P.bbgrv - base)) * 0.106;
  return extra - st - sv;
}
