import { arbeitstage, istArbeitstag, type Arbeitszeit } from '@/domain/arbeitstage';
import type { Tagebuch } from '@/domain/kennzahlen';
import { umsatzIn } from '@/domain/kennzahlen';
import { provisionFuer, type Provisionsmodell } from '@/domain/provision';
import { LEER, type Abschluss, type Angebot, type Aufgabe, type Auszahlung, type Gespraech, type Mail, type Termin } from '@/domain/typen';
import { monatPlus, plusTage, spanne, vonBerlin, type Tag } from '@/domain/zeit';

/** Alle Firmen und Personen sind frei erfunden. */
const FIRMEN = [
  'Quellgrund Verwaltung', 'Siebenlinden Immobilien', 'Kranichhof Wohnen', 'Talblick Hausverwaltung', 'Morgentau Immobilien', 'Rotbuchen WEG-Service',
  'Steinadler Verwaltung', 'Ahornpark Wohnbau', 'Mühlbachtal Immobilien', 'Sonnfeld Verwaltung', 'Birkenstein Wohnen', 'Lärchenhof Verwaltung',
] as const;

const MONATSABSCHLUESSE = [18_500, 14_200, 12_000, 11_400, 9_800, 8_600, 7_500, 5_900, 4_300, 2_800]; // Summe 95.000
const VORMONATE = [88_000, 102_000, 79_000, 71_000, 64_000, 86_000, 91_000, 58_000, 83_000, 74_000, 49_000, 97_000, 72_000, 81_000, 76_000, 52_000, 48_000, 69_000, 77_000, 63_000, 55_000, 61_000, 44_000];
const ANTEILE = [0.24, 0.19, 0.16, 0.13, 0.11, 0.09, 0.08];

/** Verteilt eine Summe ganzzahlig nach Gewichten, ohne Rest zu verlieren. */
export function verteile(summe: number, gewichte: number[]): number[] {
  const g = gewichte.reduce((a, b) => a + b, 0);
  if (!gewichte.length || g <= 0) return gewichte.map(() => 0);
  let lauf = 0, vergeben = 0;
  return gewichte.map((w) => { lauf += w; const bis = Math.round((summe * lauf) / g); const x = bis - vergeben; vergeben = bis; return x; });
}
const welle = (i: number) => 1 + 0.18 * Math.sin(i * 2.1) + 0.1 * Math.cos(i * 0.9);

export interface Datenbestand {
  tagebuch: Tagebuch; abschluesse: Abschluss[]; angebote: Angebot[]; auszahlungen: Auszahlung[];
  termine: Termin[]; aufgaben: Aufgabe[]; mails: Mail[]; gespraeche: Gespraech[];
}
export const LEERER_BESTAND: Datenbestand = { tagebuch: {}, abschluesse: [], angebote: [], auszahlungen: [], termine: [], aufgaben: [], mails: [], gespraeche: [] };

export function demodaten(heute: Tag, az: Arbeitszeit, modell: Provisionsmodell): Datenbestand {
  const q = 'demo' as const;
  const monat = spanne('monat', heute);
  const firma = (i: number) => FIRMEN[i % FIRMEN.length]!;
  const naechsterArbeitstag = (von: Tag, n: number) => { let t = von; for (let i = 0; i < n;) { t = plusTage(t, 1); if (istArbeitstag(t, az)) i++; } return t; };

  // Laufender Monat: genau die vorgegebenen Summen.
  const tage = arbeitstage({ von: monat.von, bis: heute }, az);
  const vorher = tage.filter((t) => t < heute);
  const verfuegbar = vorher.length ? vorher : [tage[0] ?? monat.von];
  const abschluesse: Abschluss[] = MONATSABSCHLUESSE.map((umsatz, i) => ({
    id: `demo-a-${i}`, quelle: q, umsatz, firma: firma(i), sparte: (['Strom', 'Strom + Gas', 'Gas'] as const)[i % 3]!, laufzeitJahre: 1 + (i % 3),
    tag: verfuegbar[Math.min(verfuegbar.length - 1, Math.floor(((i * 7) % 10) / 10 * verfuegbar.length))]!,
  }));

  const tagebuch: Tagebuch = {};
  const heuteWerte = { anrufe: 36, unternehmen: 32, entscheider: 8, vereinbart: 2, durchgefuehrt: 1, angebote: 1, verloren: 0 };
  const heuteZaehlt = vorher.length > 0;
  if (heuteZaehlt) tagebuch[heute] = { ...heuteWerte };
  const rest = (gesamt: number, k: keyof typeof heuteWerte) => gesamt - (heuteZaehlt ? heuteWerte[k] : 0);
  // Die letzten sechs Arbeitstage liegen über dem Tagesziel, damit die Serie etwas zu zeigen hat.
  const serienTage = Math.min(6, Math.max(0, verfuegbar.length - 1));
  const normal = verfuegbar.length - serienTage;
  const serienAnrufe = verfuegbar.slice(normal).map((_, i) => 57 + (i * 3) % 5);
  const uebrig = rest(800, 'anrufe') - serienAnrufe.reduce((a, b) => a + b, 0);
  const anrufe = [...verteile(uebrig, Array.from({ length: normal }, (_, i) => welle(i))), ...serienAnrufe];
  const gew = verfuegbar.map((_, i) => welle(i));
  const entscheider = verteile(rest(240, 'entscheider'), gew), vereinbart = verteile(rest(52, 'vereinbart'), gew);
  const durchgefuehrt = verteile(rest(40, 'durchgefuehrt'), gew), angebote = verteile(rest(22, 'angebote'), gew), verloren = verteile(6, gew);
  verfuegbar.forEach((t, i) => {
    tagebuch[t] = { anrufe: anrufe[i]!, unternehmen: Math.min(anrufe[i]!, Math.round(anrufe[i]! * 0.91)), entscheider: entscheider[i]!, vereinbart: vereinbart[i]!, durchgefuehrt: durchgefuehrt[i]!, angebote: angebote[i]!, verloren: verloren[i]! };
  });

  // Vergangene Monate
  VORMONATE.forEach((summe, m) => {
    const s = spanne('monat', `${monatPlus(heute, -(m + 1))}-01`);
    const at = arbeitstage(s, az);
    if (!at.length) return;
    verteile(summe / 100, ANTEILE).forEach((teil, i) => abschluesse.push({
      id: `demo-a-${m + 1}-${i}`, quelle: q, umsatz: teil * 100, firma: firma(m * 3 + i), sparte: (['Gas', 'Strom', 'Strom + Gas'] as const)[(m + i) % 3]!, laufzeitJahre: 1 + ((m + i) % 3),
      tag: at[Math.floor(((i * 5 + m) % 7) / 7 * at.length)]!,
    }));
    at.forEach((t, i) => {
      const a = Math.round((46 + ((m * 5) % 9)) * welle(i + m));
      tagebuch[t] = { ...LEER, anrufe: a, unternehmen: Math.round(a * 0.92), entscheider: Math.round(a * 0.28), vereinbart: (i + m) % 5 === 0 ? 3 : 2, durchgefuehrt: (i + m) % 4 === 0 ? 1 : 2, angebote: (i + m) % 3 === 0 ? 0 : 1, verloren: (i + m) % 5 === 0 ? 1 : 0 };
    });
  });

  // Vergangene Monate sind voll ausgezahlt, vom laufenden 4.200 €.
  const auszahlungen: Auszahlung[] = VORMONATE.flatMap((_, m): Auszahlung[] => {
    const mo = monatPlus(heute, -(m + 1));
    const s = spanne('monat', `${mo}-01`);
    const betrag = provisionFuer(umsatzIn(abschluesse, { von: `${mo.slice(0, 4)}-01-01`, bis: plusTage(s.von, -1) }), umsatzIn(abschluesse, s), modell);
    return betrag > 0 ? [{ id: `demo-z-${m + 1}`, tag: s.bis, monat: mo, betrag }] : [];
  });
  auszahlungen.push({ id: 'demo-z-0', tag: verfuegbar.at(-1)!, monat: heute.slice(0, 7), betrag: 4_200 });

  const zeit = (t: Tag, z: string) => vonBerlin(t, z).toISOString();
  const m1 = naechsterArbeitstag(heute, 1), m2 = naechsterArbeitstag(heute, 2), m3 = naechsterArbeitstag(heute, 3), m4 = naechsterArbeitstag(heute, 4);
  const geburtstag = plusTage(heute, 5);
  const termine: Termin[] = [
    { id: 'demo-t-1', quelle: q, art: 'rueckruf', titel: 'Rückruf zum Gasangebot', firma: firma(9), person: 'Miriam Falk', telefon: '+49 911 0000000', start: zeit(heute, '09:15'), ende: zeit(heute, '09:30') },
    { id: 'demo-t-2', quelle: q, art: 'kunde', titel: 'Angebotsbesprechung', firma: firma(1), person: 'Tobias Rehm', teams: 'https://teams.microsoft.com', start: zeit(heute, '10:30'), ende: zeit(heute, '11:15') },
    { id: 'demo-t-3', quelle: q, art: 'aussen', titel: 'Vertragsunterlagen vor Ort', firma: firma(3), person: 'Sabine Kolb', ort: 'Musterstraße 12, 90402 Nürnberg', fahrzeitMin: 45, start: zeit(heute, '14:00'), ende: zeit(heute, '15:00') },
    { id: 'demo-t-4', quelle: q, art: 'rueckruf', titel: 'Rückruf Vollmacht', firma: firma(5), person: 'Jonas Bittner', telefon: '+49 911 0000000', start: zeit(heute, '16:15'), ende: zeit(heute, '16:30') },
    { id: 'demo-t-5', quelle: q, art: 'kunde', titel: 'Erstgespräch Energieeinkauf', firma: firma(7), person: 'Helena Sturm', teams: 'https://teams.microsoft.com', start: zeit(heute, '17:30'), ende: zeit(heute, '18:00') },
    { id: 'demo-t-6', quelle: q, art: 'kunde', titel: 'Jahresgespräch', firma: firma(0), person: 'Katrin Voss', teams: 'https://teams.microsoft.com', start: zeit(m1, '09:30'), ende: zeit(m1, '10:15') },
    { id: 'demo-t-7', quelle: q, art: 'wiedervorlage', titel: 'Preisfenster Gas prüfen', firma: firma(8), start: zeit(m1, '13:00'), ende: zeit(m1, '13:15') },
    { id: 'demo-t-8', quelle: q, art: 'aussen', titel: 'Bestandsaufnahme Lieferstellen', firma: firma(6), person: 'Peter Hagen', ort: 'Beispielweg 4, 97070 Würzburg', fahrzeitMin: 75, start: zeit(m2, '10:00'), ende: zeit(m2, '11:30') },
    { id: 'demo-t-9', quelle: q, art: 'erinnerung', titel: 'Monatsabschluss vorbereiten', start: zeit(m3, '15:00'), ende: zeit(m3, '15:30') },
    { id: 'demo-t-10', quelle: q, art: 'kunde', titel: 'Ausschreibung Strom', firma: firma(10), person: 'Nadine Körner', teams: 'https://teams.microsoft.com', start: zeit(m4, '11:00'), ende: zeit(m4, '11:45') },
    { id: 'demo-t-11', quelle: q, art: 'geburtstag', titel: 'Geburtstag Tobias Rehm', firma: firma(1), ganztag: true, start: zeit(geburtstag, '00:00'), ende: zeit(plusTage(geburtstag, 1), '00:00') },
  ];
  const aufgaben: Aufgabe[] = [
    { id: 'demo-g-1', quelle: q, titel: 'Angebot nachfassen', firma: firma(2), prio: 'hoch', faellig: heute },
    { id: 'demo-g-2', quelle: q, titel: 'Verbrauchsdaten anfordern', firma: firma(4), prio: 'mittel', faellig: heute },
    { id: 'demo-g-3', quelle: q, titel: 'Vollmacht prüfen', firma: firma(5), prio: 'mittel', faellig: heute },
    { id: 'demo-g-4', quelle: q, titel: 'Lieferstellenliste ergänzen', firma: firma(6), prio: 'niedrig', faellig: heute },
    { id: 'demo-g-5', quelle: q, titel: 'Preisvergleich vorbereiten', firma: firma(8), prio: 'hoch', faellig: m1 },
    { id: 'demo-g-6', quelle: q, titel: 'Referenzen zusammenstellen', firma: firma(11), prio: 'niedrig', faellig: m3 },
  ];
  const mails: Mail[] = [
    { id: 'demo-m-1', quelle: q, von: 'Katrin Voss', betreff: 'Unterlagen für das Jahresgespräch', vorschau: 'Anbei die Verbrauchsübersicht der letzten zwölf Monate.', zeit: zeit(heute, '08:42'), gelesen: false },
    { id: 'demo-m-2', quelle: q, von: 'Tobias Rehm', betreff: 'Rückfrage zur Laufzeit', vorschau: 'Wäre auch eine Bindung über zwei Jahre möglich?', zeit: zeit(heute, '07:55'), gelesen: false },
    { id: 'demo-m-3', quelle: q, von: 'Peter Hagen', betreff: 'Anfahrt und Parken', vorschau: 'Bitte die Einfahrt im Hof nutzen.', zeit: zeit(plusTage(heute, -1), '16:20'), gelesen: true },
    { id: 'demo-m-4', quelle: q, von: 'Nadine Körner', betreff: 'Termin bestätigt', vorschau: 'Der Termin passt uns gut.', zeit: zeit(plusTage(heute, -1), '11:05'), gelesen: true },
  ];
  const angeboteListe: Angebot[] = [
    { id: 'demo-o-1', quelle: q, firma: firma(2), umsatz: 14_500, chance: 0.6, erstellt: plusTage(heute, -12), letzterKontakt: plusTage(heute, -6), entscheidungBis: plusTage(heute, 2) },
    { id: 'demo-o-2', quelle: q, firma: firma(1), umsatz: 9_200, chance: 0.75, erstellt: plusTage(heute, -5), letzterKontakt: plusTage(heute, -1), entscheidungBis: plusTage(heute, 6) },
    { id: 'demo-o-3', quelle: q, firma: firma(8), umsatz: 22_000, chance: 0.3, erstellt: plusTage(heute, -24), letzterKontakt: plusTage(heute, -16) },
    { id: 'demo-o-4', quelle: q, firma: firma(10), umsatz: 6_800, chance: 0.5, erstellt: plusTage(heute, -8), letzterKontakt: plusTage(heute, -3), entscheidungBis: plusTage(heute, 14) },
  ];
  return { tagebuch, abschluesse: abschluesse.sort((a, b) => b.tag.localeCompare(a.tag)), angebote: angeboteListe, auszahlungen, termine, aufgaben, mails, gespraeche: [] };
}
