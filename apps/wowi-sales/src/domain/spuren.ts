import type { Termin } from './typen';

export interface Platz { termin: Termin; /** Minuten seit Tagesbeginn */ von: number; bis: number; spur: number; spuren: number }
/** Legt überlappende Termine nebeneinander. Termine unter 30 Minuten bekommen die Höhe einer halben Stunde, damit ihr Text lesbar bleibt. */
export function spuren(termine: Termin[], tagesbeginn: number): Platz[] {
  const min = (iso: string) => Math.max(0, Math.min(1440, (Date.parse(iso) - tagesbeginn) / 60_000));
  const alle = termine.map((termin) => { const von = Math.min(1410, min(termin.start)); return { termin, von, bis: Math.max(von + 30, min(termin.ende)), spur: 0, spuren: 1 }; }).sort((a, b) => a.von - b.von || b.bis - a.bis);
  let gruppe: Platz[] = [], ende = -1;
  const schliesse = () => { const n = Math.max(1, ...gruppe.map((p) => p.spur + 1)); gruppe.forEach((p) => { p.spuren = n; }); gruppe = []; };
  for (const p of alle) {
    if (p.von >= ende) { schliesse(); ende = -1; }
    let s = 0; while (gruppe.some((g) => g.spur === s && g.bis > p.von)) s++;
    p.spur = s; gruppe.push(p); ende = Math.max(ende, p.bis);
  }
  schliesse();
  return alle;
}
