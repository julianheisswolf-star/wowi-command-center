import { arbeitstage, type Arbeitszeit } from './arbeitstage';
import { provisionAuf, provisionFuer, type Provisionsmodell } from './provision';
import { LEER, type Abschluss, type Angebot, type Auszahlung, type Tageswerte, type Ziele } from './typen';
import { inSpanne, monatPlus, plusTage, spanne, teile, vorherige, type Spanne, type Tag, type Zeitraum } from './zeit';

export type Tagebuch = Record<Tag, Tageswerte>;

export const umsatzIn = (a: Abschluss[], s: Spanne) => a.reduce((n, x) => (inSpanne(x.tag, s) ? n + x.umsatz : n), 0);
const quote = (teil: number, ganz: number) => (ganz > 0 ? teil / ganz : null);

export function auswertung(tagebuch: Tagebuch, abschluesse: Abschluss[], s: Spanne, a: Arbeitszeit, heute: Tag) {
  const w: Tageswerte = { ...LEER };
  for (const [tag, v] of Object.entries(tagebuch)) if (inSpanne(tag, s)) for (const k of Object.keys(w) as (keyof Tageswerte)[]) w[k] += v[k];
  const deals = abschluesse.filter((x) => inSpanne(x.tag, s));
  const umsatz = deals.reduce((n, x) => n + x.umsatz, 0);
  const tage = arbeitstage({ von: s.von, bis: s.bis < heute ? s.bis : heute }, a).length;
  return {
    ...w, gewonnen: deals.length, umsatz,
    quoten: {
      anrufEntscheider: quote(w.entscheider, w.anrufe),
      entscheiderTermin: quote(w.vereinbart, w.entscheider),
      terminAngebot: quote(w.angebote, w.durchgefuehrt),
      angebotAbschluss: quote(deals.length, w.angebote),
      terminAbschluss: quote(deals.length, w.durchgefuehrt),
    },
    auftragswert: quote(umsatz, deals.length),
    proArbeitstag: quote(umsatz, tage),
  };
}
export type Auswertung = ReturnType<typeof auswertung>;

/** Vorperiode, abgeschnitten auf dieselbe Zahl vergangener Arbeitstage. So wird ein laufender Monat nicht mit einem ganzen verglichen. */
export function vergleichsspanne(art: Zeitraum | 'frei', s: Spanne, heute: Tag, a: Arbeitszeit): Spanne {
  const v = vorherige(art, s);
  if (heute > s.bis || heute < s.von) return v;
  const bisher = arbeitstage({ von: s.von, bis: heute }, a).length;
  const tage = arbeitstage(v, a);
  if (bisher >= tage.length) return v;
  return { von: v.von, bis: bisher ? tage[bisher - 1]! : v.von };
}

export interface Verlaufspunkt { tag: Tag; ist: number | null; soll: number; prognose: number | null }
/** Kumulierter Verlauf: Ist bis heute, Soll nach Arbeitstagen, Prognose mit dem bisherigen Schnitt je Arbeitstag. */
export function verlauf(abschluesse: Abschluss[], ziel: number, s: Spanne, heute: Tag, a: Arbeitszeit): Verlaufspunkt[] {
  const arbeit = new Set(arbeitstage(s, a));
  const jeTag = new Map<Tag, number>();
  for (const x of abschluesse) if (inSpanne(x.tag, s)) jeTag.set(x.tag, (jeTag.get(x.tag) ?? 0) + x.umsatz);
  const bisHeute = [...arbeit].filter((t) => t <= heute).length;
  const istHeute = umsatzIn(abschluesse, { von: s.von, bis: heute < s.bis ? heute : s.bis });
  const schnitt = bisHeute ? istHeute / bisHeute : 0;
  const punkte: Verlaufspunkt[] = [];
  let ist = 0, n = 0, prognose = istHeute;
  for (let t = s.von; t <= s.bis; t = plusTage(t, 1)) {
    ist += jeTag.get(t) ?? 0;
    if (arbeit.has(t)) { n++; if (t > heute) prognose += schnitt; }
    punkte.push({ tag: t, ist: t <= heute ? ist : null, soll: arbeit.size ? (ziel * n) / arbeit.size : 0, prognose: t >= heute ? prognose : null });
  }
  return punkte;
}

/** Ziel für einen beliebigen Zeitraum: Tag, Woche und freie Spannen bekommen ihren Anteil am Monatsziel nach Arbeitstagen. */
export function zielFuer(art: Zeitraum | 'frei', s: Spanne, z: Ziele, a: Arbeitszeit): number {
  if (art === 'monat') return z.monat;
  if (art === 'quartal') return z.quartal;
  if (art === 'jahr') return z.jahr;
  return arbeitstage(s, a).reduce((summe, t) => summe + z.monat / Math.max(1, arbeitstage(spanne('monat', t), a).length), 0);
}

export function provisionsstand(abschluesse: Abschluss[], angebote: Angebot[], auszahlungen: Auszahlung[], m: Provisionsmodell, heute: Tag) {
  const jahr = String(teile(heute).jahr);
  const monat = heute.slice(0, 7);
  const jeMonat = (mo: string) => {
    const j = spanne('jahr', `${mo}-01`);
    const vorher = umsatzIn(abschluesse, { von: j.von, bis: plusTage(`${mo}-01`, -1) });
    const umsatz = umsatzIn(abschluesse, spanne('monat', `${mo}-01`));
    const verdient = provisionFuer(vorher, umsatz, m);
    const ausgezahlt = auszahlungen.filter((x) => x.monat === mo).reduce((n, x) => n + x.betrag, 0);
    return { monat: mo, umsatz, verdient, ausgezahlt, ausstehend: Math.max(0, verdient - ausgezahlt) };
  };
  const jahresumsatz = umsatzIn(abschluesse, spanne('jahr', heute));
  const verdient = provisionAuf(jahresumsatz, m);
  const ausgezahlt = auszahlungen.filter((x) => x.monat.startsWith(jahr)).reduce((n, x) => n + x.betrag, 0);
  const offen = angebote.reduce((n, x) => n + x.umsatz, 0);
  const gewichtet = angebote.reduce((n, x) => n + x.umsatz * x.chance, 0);
  return {
    aktuell: jeMonat(monat), vormonat: jeMonat(monatPlus(heute, -1)), jeMonat,
    jahr: { umsatz: jahresumsatz, verdient, ausgezahlt, ausstehend: Math.max(0, verdient - ausgezahlt) },
    /** Prognose, noch nicht verdient */
    prognose: { erwartet: provisionFuer(jahresumsatz, gewichtet, m), potenzial: provisionFuer(jahresumsatz, offen, m), umsatzOffen: offen, umsatzGewichtet: gewichtet },
  };
}

export function besterMonat(abschluesse: Abschluss[]): { monat: string; umsatz: number } | null {
  const m = new Map<string, number>();
  for (const x of abschluesse) m.set(x.tag.slice(0, 7), (m.get(x.tag.slice(0, 7)) ?? 0) + x.umsatz);
  return [...m].reduce<{ monat: string; umsatz: number } | null>((b, [monat, umsatz]) => (!b || umsatz > b.umsatz ? { monat, umsatz } : b), null);
}
