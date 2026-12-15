/**
 * Lohnsteuer, Solidaritätszuschlag und Kirchensteuer-Bemessungsgrundlage
 * nach dem BMF-Programmablaufplan 2026 (Stand 12.11.2025), Steuerklasse IV.
 * Sozialversicherung: Arbeitnehmeranteile, gesetzlich versichert, außerhalb Sachsens.
 */
export interface Parameter {
  gfb: number; anp: number; kfb: number; bbgkv: number; bbgrv: number; solz: number; pvKl: number;
  /** false = Steuertarif des Jahres noch nicht final, es wird der Tarif 2026 verwendet */
  fin: boolean;
}
export interface Optionen {
  /** voller Zusatzbeitrag der Krankenkasse in Prozent, z. B. 2.18 */
  kvz: number;
  /** Zahl der Kinderfreibeträge laut ELStAM */
  zkf: number;
  /** Kirchensteuersatz in Prozent (8 Bayern, 9 sonst, 0 ohne) */
  kist: number;
  /** Elterneigenschaft in der Pflegeversicherung (kein Kinderlosenzuschlag) */
  kind: boolean;
}

export const PAR: Record<number, Parameter> = {
  2026: { gfb: 12348, anp: 1230, kfb: 4878, bbgkv: 69750, bbgrv: 101400, solz: 20350, pvKl: 0.006, fin: true },
  // SV-Werte 2027 final (Rechengrößenverordnung, Bundesrat 20.11.2026); Tarif 2027 noch offen -> Tarif 2026
  2027: { gfb: 12348, anp: 1430, kfb: 5028, bbgkv: 76500, bbgrv: 106200, solz: 20350, pvKl: 0.009, fin: false },
};
export const parFor = (jahr: number): Parameter => PAR[jahr] ?? (jahr < 2026 ? PAR[2026] : PAR[2027]);

/** Tarifliche Einkommensteuer nach § 32a EStG (UPTAB26), Grundtarif */
export function tarif(x0: number, P: Parameter): number {
  const x = Math.floor(x0);
  let st: number;
  if (x <= P.gfb) st = 0;
  else if (x < 17800) { const y = (x - P.gfb) / 1e4; st = (914.51 * y + 1400) * y; }
  else if (x < 69879) { const z = (x - 17799) / 1e4; st = (173.1 * z + 2397) * z + 1034.87; }
  else if (x < 277826) st = x * 0.42 - 11135.63;
  else st = x * 0.45 - 19470.38;
  return Math.floor(st);
}

/** Jahreslohnsteuer (st) und Bemessungsgrundlage für Soli/Kirchensteuer (jbmg) für einen Jahresarbeitslohn */
export function jahresSt(zre4: number, P: Parameter, o: Optionen): { st: number; jbmg: number } {
  const rv = Math.min(zre4, P.bbgrv), kv = Math.min(zre4, P.bbgkv);
  const vspr = rv * 0.093, vspalv = rv * 0.013, vspkvpv = kv * (0.07 + o.kvz / 200 + 0.018);
  let vsp = Math.ceil(vspkvpv + vspr);
  const vspn = Math.ceil(vspr + Math.min(vspalv + vspkvpv, 1900));
  if (vspn > vsp) vsp = vspn;
  const zve = Math.max(0, zre4 - P.anp - 36 - vsp);
  return { st: tarif(zve, P), jbmg: tarif(Math.max(0, zve - o.zkf * P.kfb), P) };
}

export const soli = (jbmg: number, P: Parameter): number =>
  jbmg <= P.solz ? 0 : Math.min(jbmg * 0.055, (jbmg - P.solz) * 0.119);

export const c2 = (v: number) => Math.round(v * 100) / 100;
const fl = (v: number) => Math.floor(v * 100) / 100;

export interface Abzuege { lst: number; solz: number; kist: number; kv: number; pv: number; rv: number; av: number; st: number; sv: number }

/** Monatsabrechnung eines laufenden Bruttolohns */
export function laufend(brutto: number, jahr: number, o: Optionen): Abzuege & { P: Parameter } {
  const P = parFor(jahr), j = jahresSt(brutto * 12, P, o);
  const lst = fl(j.st / 12), solz = fl(soli(j.jbmg, P) / 12), kist = c2(fl(j.jbmg / 12) * o.kist / 100);
  const kvb = Math.min(brutto, P.bbgkv / 12), rvb = Math.min(brutto, P.bbgrv / 12);
  const kv = c2(kvb * (0.073 + o.kvz / 200)), pv = c2(kvb * (0.018 + (o.kind ? 0 : P.pvKl)));
  const rv = c2(rvb * 0.093), av = c2(rvb * 0.013);
  return { lst, solz, kist, kv, pv, rv, av, st: c2(lst + solz + kist), sv: c2(kv + pv + rv + av), P };
}
