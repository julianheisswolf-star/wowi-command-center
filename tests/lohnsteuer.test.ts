import { describe, expect, it } from 'vitest';
import { PAR, jahresSt, laufend } from '../src/lib/lohnsteuer';

const ohne = { kvz: 2.9, zkf: 0, kist: 0, kind: true };

describe('Lohnsteuer 2026 gegen BMF-Prüftabelle (allgemeine Tabelle, StKl IV, KVZ 2,90)', () => {
  // Jahresbruttolohn = Obergrenze der Tabellenstufe, erwartete Jahreslohnsteuer laut PAP 2026, Anlage 2
  const faelle: [number, number][] = [
    [17531.99, 55], [20015.99, 404], [30023.99, 2299], [45035.99, 5659], [50003.99, 6882],
    [60011.99, 9514], [75023.99, 14090], [90035.99, 19627], [100007.99, 23426], [110015.99, 27575],
  ];
  it.each(faelle)('%d € → %d €', (brutto, erwartet) => {
    expect(jahresSt(brutto, PAR[2026], ohne).st).toBe(erwartet);
  });
});

describe('Monatsabrechnung Julian (Bayern, BKK firmus 2,18 %, 0,5 Kinderfreibeträge)', () => {
  const o = { kvz: 2.18, zkf: 0.5, kist: 8, kind: true };
  it('4.000 € brutto Dezember 2026', () => {
    const a = laufend(4000, 2026, o);
    expect(a.lst).toBe(536.25);
    expect(a.solz).toBe(0);
    expect(4000 - a.st - a.sv).toBeCloseTo(2594.19, 2);
  });
  it('Sozialversicherung wird an der Beitragsbemessungsgrenze gekappt', () => {
    const a = laufend(9000, 2026, o);
    expect(a.kv).toBeCloseTo(5812.5 * (0.073 + 0.0109), 2);
    expect(a.rv).toBeCloseTo(8450 * 0.093, 2);
  });
});
