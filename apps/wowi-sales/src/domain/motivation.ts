import { istArbeitstag, type Arbeitszeit } from './arbeitstage';
import { besterMonat, umsatzIn, type Tagebuch } from './kennzahlen';
import type { Abschluss, Ziele } from './typen';
import { plusTage, spanne, teile, type Tag } from './zeit';

/** Arbeitstage in Folge mit erreichtem Tagesziel. Freie Tage unterbrechen nicht, der laufende Tag zählt erst, wenn das Ziel erreicht ist. */
export function serie(tagebuch: Tagebuch, ziel: number, a: Arbeitszeit, heute: Tag): { aktuell: number; rekord: number } {
  const tage = Object.keys(tagebuch).sort();
  if (!tage.length || ziel <= 0) return { aktuell: 0, rekord: 0 };
  let lauf = 0, rekord = 0;
  for (let t = tage[0]!; t <= heute; t = plusTage(t, 1)) {
    if (!istArbeitstag(t, a)) continue;
    if ((tagebuch[t]?.unternehmen ?? 0) >= ziel) rekord = Math.max(rekord, ++lauf);
    else if (t < heute) lauf = 0;
  }
  return { aktuell: lauf, rekord };
}

export interface Auszeichnung { id: string; name: string; beschreibung: string; stand: number; ziel: number; erreicht: boolean; art: 'zahl' | 'euro' }

export function auszeichnungen(tagebuch: Tagebuch, abschluesse: Abschluss[], z: Ziele, heute: Tag): Auszeichnung[] {
  const anrufe = Object.values(tagebuch).reduce((n, t) => n + t.anrufe, 0);
  const umsatz = abschluesse.reduce((n, x) => n + x.umsatz, 0);
  const monat = umsatzIn(abschluesse, spanne('monat', heute));
  const jahr = umsatzIn(abschluesse, spanne('jahr', heute));
  const bester = besterMonat(abschluesse)?.umsatz ?? 0;
  const besterZuvor = besterMonat(abschluesse.filter((x) => x.tag < spanne('monat', heute).von))?.umsatz ?? 0;
  const jahre = [...new Set(abschluesse.map((x) => x.tag.slice(0, 4)))].map((j) => umsatzIn(abschluesse, { von: `${j}-01-01`, bis: `${j}-12-31` }));
  const neu = (id: string, name: string, beschreibung: string, stand: number, ziel: number, art: 'zahl' | 'euro' = 'zahl', erreicht = ziel > 0 && stand >= ziel): Auszeichnung => ({ id, name, beschreibung, stand, ziel, erreicht, art });
  return [
    neu('abschluss-1', 'Erster Abschluss', 'Dein erster gewonnener Kunde', abschluesse.length, 1),
    neu('anrufe-100', '100 Anrufe', 'Warmtelefoniert', anrufe, 100),
    neu('anrufe-1000', '1.000 Anrufe', 'Ausdauer zahlt sich aus', anrufe, 1000),
    neu('abschluss-10', '10 Abschlüsse', 'Zweistellig', abschluesse.length, 10),
    neu('umsatz-100', '100.000 € Umsatz', 'Sechsstellig', umsatz, 100_000, 'euro'),
    neu('umsatz-250', '250.000 € Umsatz', 'Eine Viertelmillion', umsatz, 250_000, 'euro'),
    neu('umsatz-500', '500.000 € Umsatz', 'Halbe Strecke zur Million', umsatz, 500_000, 'euro'),
    neu('umsatz-1000', 'Umsatzmillionär', 'Eine Million Umsatz insgesamt', umsatz, 1_000_000, 'euro'),
    neu('monatsziel', 'Monatsziel erreicht', 'Mindestens ein Monat am Ziel', Math.max(bester, monat), z.monat, 'euro'),
    neu('jahresziel', 'Jahresziel erreicht', 'Ein ganzes Jahr am Ziel', Math.max(jahr, ...jahre, 0), z.jahr, 'euro'),
    neu('rekord', 'Persönlicher Rekord', 'Bester Monat bisher', monat, besterZuvor, 'euro', besterZuvor > 0 && monat > besterZuvor),
  ];
}

/** Schlüssel aller aktuell erreichten Ziele, wichtigstes zuerst. Grundlage für das einmalige Konfetti. */
export function erreichteZiele(abschluesse: Abschluss[], z: Ziele, heute: Tag): { schluessel: string; name: string }[] {
  const { jahr, monat } = teile(heute);
  const arten = [['jahr', 'Jahresziel', `jahr-${jahr}`], ['quartal', 'Quartalsziel', `quartal-${jahr}-${Math.ceil(monat / 3)}`], ['monat', 'Monatsziel', `monat-${heute.slice(0, 7)}`]] as const;
  return arten.filter(([art]) => z[art] > 0 && umsatzIn(abschluesse, spanne(art, heute)) >= z[art]).map(([, name, schluessel]) => ({ schluessel, name }));
}
