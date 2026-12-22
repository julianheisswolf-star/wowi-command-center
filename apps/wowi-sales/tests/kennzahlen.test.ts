import { describe, expect, it } from 'vitest';
import { demodaten, LEERER_BESTAND, verteile } from '@/data/demo';
import { gefaehrdet, morgenbriefing, zielanalyse, empfehlungen, tagesabschluss, type Lage } from '@/domain/briefing';
import { auswertung, provisionsstand, umsatzIn, vergleichsspanne, verlauf, zielFuer } from '@/domain/kennzahlen';
import { auszeichnungen, serie } from '@/domain/motivation';
import { MODELL_AUFTRAG } from '@/domain/provision';
import { stufeFuer, zielstand } from '@/domain/status';
import { LEER, type Ziele } from '@/domain/typen';
import { spanne } from '@/domain/zeit';
import { AZ } from './hilfe';

const Z: Ziele = { monat: 100_000, quartal: 250_000, jahr: 1_000_000, tagUnternehmen: 50, tagEntscheider: 10, tagTermine: 3 };
const HEUTE = '2026-12-22';
const D = demodaten(HEUTE, AZ, MODELL_AUFTRAG);
const monat = spanne('monat', HEUTE);

describe('Leistungsstatus', () => {
  it('trifft jede Grenze', () => {
    const name = (t: number) => stufeFuer(t, 0)?.name;
    expect([0, 0.399, 0.4, 0.7, 0.899, 0.9, 1, 1.199, 1.2, 1.5, 3].map(name)).toEqual(['Niete', 'Niete', 'Luft nach oben', 'Aufholjagd', 'Aufholjagd', 'Im Flow', 'Überflieger', 'Überflieger', 'Maschine', 'Legende', 'Legende']);
  });
  it('gibt bei vollem Ziel mindestens Überflieger', () => { expect(stufeFuer(0.95, 1)?.name).toBe('Überflieger'); expect(stufeFuer(1.6, 1.1)?.name).toBe('Legende'); expect(stufeFuer(null, 1)?.name).toBe('Überflieger'); });
  it('trennt Zielerreichung und Tempo', () => {
    const s = zielstand(95_000, 100_000, monat, HEUTE, AZ);
    expect(s.erreicht).toBe(0.95);
    expect([s.tageVorbei, s.tageGesamt, s.tageRest]).toEqual([15, 22, 7]);
    expect(s.tempo).toBeCloseTo(95_000 / (100_000 * 15 / 22), 6);
    expect(s.proTag).toBeCloseTo(5_000 / 7, 6);
  });
  it('hat am ersten Arbeitstag noch kein Tempo und nach dem Monat keinen Resttag', () => {
    expect(zielstand(0, 100_000, monat, '2026-12-01', AZ).stufe).toBeNull();
    expect(zielstand(50_000, 100_000, monat, '2027-01-02', AZ).proTag).toBeNull();
    expect(zielstand(10, 0, monat, HEUTE, AZ)).toMatchObject({ erreicht: 0, tempo: null, stufe: null });
  });
});

describe('Demodaten passen zu den Vorgaben', () => {
  // An beliebigen Tagen gestartet müssen die Summen stimmen, auch am Monatsersten und an Neujahr.
  it.each(['2026-12-22', '2026-12-31', '2027-01-01', '2027-01-04', '2027-02-01', '2027-05-01', '2028-02-29'])('am %s', (heute) => {
    const d = demodaten(heute, AZ, MODELL_AUFTRAG);
    const a = auswertung(d.tagebuch, d.abschluesse, spanne('monat', heute), AZ, heute);
    expect(a).toMatchObject({ umsatz: 95_000, anrufe: 800, entscheider: 240, durchgefuehrt: 40, gewonnen: 10 });
    expect(a.quoten.terminAbschluss).toBe(0.25);
    const p = provisionsstand(d.abschluesse, d.angebote, d.auszahlungen, MODELL_AUFTRAG, heute);
    expect(p.aktuell).toMatchObject({ verdient: 5_700, ausgezahlt: 4_200, ausstehend: 1_500 });
    expect(p.vormonat.ausstehend).toBeCloseTo(0, 2);
    for (const t of Object.values(d.tagebuch)) for (const w of Object.values(t)) expect(w).toBeGreaterThanOrEqual(0);
  });
  it('verteilt ohne Rest', () => { expect(verteile(100, [1, 1, 1]).reduce((a, b) => a + b)).toBe(100); expect(verteile(5, [])).toEqual([]); });
});

describe('Auswertung', () => {
  it('teilt nie durch null', () => {
    const a = auswertung({}, [], monat, AZ, HEUTE);
    expect(Object.values(a.quoten)).toEqual([null, null, null, null, null]);
    expect(a.auftragswert).toBeNull();
    const p = provisionsstand([], [], [], MODELL_AUFTRAG, HEUTE);
    expect(p.jahr).toEqual({ umsatz: 0, verdient: 0, ausgezahlt: 0, ausstehend: 0 });
  });
  it('vergleicht den laufenden Monat mit gleich vielen Arbeitstagen', () => {
    const v = vergleichsspanne('monat', monat, HEUTE, AZ);
    expect(v.von).toBe('2026-11-01');
    expect(v.bis).toBe('2026-11-23');
    expect(vergleichsspanne('monat', spanne('monat', '2026-10-05'), HEUTE, AZ)).toEqual(spanne('monat', '2026-09-05'));
  });
  it('führt den Verlauf bis heute und die Prognose danach', () => {
    const v = verlauf(D.abschluesse, 100_000, monat, HEUTE, AZ);
    expect(v).toHaveLength(31);
    expect(v.find((p) => p.tag === HEUTE)).toMatchObject({ ist: 95_000, prognose: 95_000 });
    expect(v.at(-1)!.soll).toBeCloseTo(100_000, 6);
    expect(v.at(-1)!.ist).toBeNull();
    expect(v.at(-1)!.prognose).toBeCloseTo((95_000 / 16) * 22, 4);
  });
  it('bricht das Monatsziel auf Tage herunter', () => { expect(zielFuer('tag', spanne('tag', HEUTE), Z, AZ)).toBeCloseTo(100_000 / 22, 6); expect(zielFuer('tag', spanne('tag', '2026-12-25'), Z, AZ)).toBe(0); });
  it('trennt verdient, ausgezahlt und Prognose', () => {
    const p = provisionsstand(D.abschluesse, D.angebote, D.auszahlungen, MODELL_AUFTRAG, HEUTE);
    expect(p.jahr.verdient).toBeCloseTo(p.jahr.ausgezahlt + 1_500, 2);
    expect(p.prognose.potenzial).toBeCloseTo(52_500 * 0.06, 2);
    expect(p.prognose.erwartet).toBeLessThan(p.prognose.potenzial);
    expect(umsatzIn(D.abschluesse, spanne('jahr', HEUTE))).toBe(p.jahr.umsatz);
  });
});

describe('Serie', () => {
  const t = (u: number) => ({ ...LEER, unternehmen: u });
  it('überspringt Wochenende, Feiertag und Urlaub', () => {
    const buch = { '2026-12-23': t(50), '2026-12-24': t(55), '2026-12-28': t(60) };
    expect(serie(buch, 50, AZ, '2026-12-28')).toEqual({ aktuell: 3, rekord: 3 });
    expect(serie(buch, 50, { ...AZ, urlaub: [{ id: 'u', von: '2026-12-29', bis: '2026-12-31' }] }, '2027-01-02').aktuell).toBe(3);
  });
  it('lässt den laufenden Tag offen und bricht bei verfehltem Ziel', () => {
    expect(serie({ '2026-12-21': t(50), '2026-12-22': t(10) }, 50, AZ, '2026-12-22').aktuell).toBe(1);
    expect(serie({ '2026-12-18': t(50), '2026-12-21': t(49), '2026-12-22': t(50) }, 50, AZ, '2026-12-22')).toEqual({ aktuell: 1, rekord: 1 });
    expect(serie({}, 50, AZ, HEUTE)).toEqual({ aktuell: 0, rekord: 0 });
  });
  it('zeigt in der Demo eine laufende Serie', () => { expect(serie(D.tagebuch, 50, AZ, HEUTE).aktuell).toBe(6); });
});

describe('Auszeichnungen', () => {
  it('vergibt nach Stand', () => {
    const a = Object.fromEntries(auszeichnungen(D.tagebuch, D.abschluesse, Z, HEUTE).map((x) => [x.id, x.erreicht]));
    expect(a).toMatchObject({ 'abschluss-1': true, 'anrufe-1000': true, 'umsatz-1000': true, monatsziel: true, rekord: false });
    expect(auszeichnungen({}, [], Z, HEUTE).some((x) => x.erreicht)).toBe(false);
  });
});

describe('Assistent', () => {
  const lage: Lage = {
    gruss: 'Guten Morgen', vorname: 'Julian', heute: HEUTE, termine: D.termine, aufgaben: D.aufgaben, angebote: D.angebote, ziele: Z, modell: MODELL_AUFTRAG,
    tag: D.tagebuch[HEUTE]!, monat: zielstand(95_000, 100_000, monat, HEUTE, AZ), jahresumsatz: 900_000,
  };
  it('spricht das Morgenbriefing', () => { expect(morgenbriefing(lage).replace(/\u00a0/g, ' ')).toBe('Guten Morgen, Julian. Heute stehen drei Kundentermine und zwei Rückrufe an. Für dein Monatsziel fehlen dir noch 5.000 € Umsatz.'); });
  it('beugt die Einzahl', () => {
    const eins = { ...lage, termine: D.termine.filter((t) => t.id === 'demo-t-1') };
    expect(morgenbriefing(eins)).toContain('Heute steht ein Rückruf an.');
    expect(morgenbriefing({ ...lage, termine: [] })).toContain('kein Kundentermin');
  });
  it('findet gefährdete Angebote', () => { expect(gefaehrdet(D.angebote, HEUTE).map((g) => g.angebot.id)).toEqual(['demo-o-1', 'demo-o-3']); });
  it('bleibt ohne Daten ruhig', () => {
    const leer: Lage = { ...lage, termine: [], aufgaben: [], angebote: [], tag: LEER, monat: zielstand(0, 0, monat, HEUTE, AZ), jahresumsatz: 0 };
    expect(zielanalyse(leer)).toContain('kein Ziel');
    expect(empfehlungen(leer)).toEqual(['Noch 50 Kontakte bis zum Tagesziel.']);
    expect(tagesabschluss(leer)).toContain('keine Unternehmen');
    expect(LEERER_BESTAND.termine).toEqual([]);
  });
});
