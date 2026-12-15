export interface Firma { n: string; ort: string; we: number; typ: string; sig: number; s: string }
export interface Markt { stand: string; quelle: string; firmen: Firma[] }
export interface Bewertet extends Firma { id: string; score: number; hot: boolean; rang: number; ring: number; next: string }

/** Größe: Sweet Spot 3.000–20.000 WE; sehr große Bestände haben lange Entscheidungswege und Vergabepflicht */
export const groessePunkte = (we: number) => (!we ? 15 : we < 2000 ? 12 : we < 3000 ? 20 : we <= 20000 ? 35 : 25);
const ohneVergaberecht = (t: string) => t === 'Genossenschaft' || t === 'kirchlich' || t === 'privat';
export const zugangPunkte = (t: string) => (ohneVergaberecht(t) ? 25 : 12);
export const score = (f: Firma) => Math.round(((groessePunkte(f.we) + zugangPunkte(f.typ) + f.sig * 12) / 84) * 100);

export const RINGE = [{ l: 'Rang 1–4', bis: 4 }, { l: 'Rang 5–9', bis: 9 }, { l: 'Rang 10–14', bis: 14 }, { l: 'Rang 15–20', bis: 20 }];

const naechsterSchritt = (f: Firma) =>
  f.sig >= 2 ? `Signal aufgreifen: ${f.s.split(';')[0]}, Termin zur Energiestrategie anfragen`
    : ohneVergaberecht(f.typ) ? 'Vorstand/Technik direkt ansprechen: Bestandsanalyse anbieten (kein Vergaberecht)'
      : 'Vergabeweg klären (öffentlicher Auftraggeber?), Messdienst/Fernablesung 31.12.2026 als Einstieg';

export function top20(m: Markt): Bewertet[] {
  return m.firmen
    .map((f, i) => ({ ...f, id: 'c' + i, score: score(f), hot: f.sig >= 2, rang: 0, ring: 0, next: naechsterSchritt(f) }))
    .sort((a, b) => b.score - a.score || b.we - a.we)
    .slice(0, 20)
    .map((c, i) => ({ ...c, rang: i + 1, ring: RINGE.findIndex((r) => i < r.bis) }));
}
