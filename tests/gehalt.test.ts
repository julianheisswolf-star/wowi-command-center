import { describe, expect, it } from 'vitest';
import { abrechnungMonat, anspruch, fixFuer, mi, provisionFuer, satz, type Einstellungen } from '../src/lib/gehalt';

const basis: Einstellungen = { start: '2026-12-01', kvz: 2.18, zkf: 0.5, kist: 8, kind: true, ver: [] };

describe('Fixgehalt und Probezeit', () => {
  it('4.000 € bis Mai 2027, 4.500 € ab Juni 2027', () => {
    expect(fixFuer(mi(2027, 4), basis)).toBe(4000);
    expect(fixFuer(mi(2027, 5), basis)).toBe(4500);
  });
});

describe('Provisionsstufen', () => {
  it('6 / 7 / 8 % auf den gesamten Jahres-VoC', () => {
    expect(satz(1_000_000)).toBe(0.06);
    expect(satz(1_000_001)).toBe(0.07);
    expect(satz(1_500_001)).toBe(0.08);
    expect(anspruch(1_250_000)).toBeCloseTo(87_500);
    expect(anspruch(1_750_000)).toBeCloseTo(140_000);
  });
  it('Auszahlung komplett im Folgemonat, Stufensprung wird nachgezahlt', () => {
    const e = { ...basis, ver: [
      { k: 'A', voc: 900_000, lz: 48, ab: '2027-02' },
      { k: 'B', voc: 200_000, lz: 36, ab: '2027-04' },
    ] };
    expect(provisionFuer(mi(2027, 1), e)).toBe(0);
    expect(provisionFuer(mi(2027, 2), e)).toBeCloseTo(54_000);
    // April: 1,1 Mio. → 7 % auf alles = 77.000, davon 54.000 schon gezahlt
    expect(provisionFuer(mi(2027, 4), e)).toBeCloseTo(23_000);
  });
});

describe('Monatsabrechnung mit Einmalprovision', () => {
  it('Netto liegt zwischen 0 und Brutto, Abzüge auf die Provision werden ausgewiesen', () => {
    const e = { ...basis, ver: [{ k: 'Test', voc: 400_000, lz: 48, ab: '2027-02' }] };
    const a = abrechnungMonat(mi(2027, 2), e);
    expect(a.prov).toBeCloseTo(24_000);
    expect(a.net).toBeGreaterThan(15_000);
    expect(a.net).toBeLessThan(a.b);
    expect(a.pst).toBeGreaterThan(0);
    expect(a.psv).toBeGreaterThan(0);
  });
  it('ohne Provision entspricht das Netto der laufenden Abrechnung', () => {
    expect(abrechnungMonat(mi(2026, 11), basis).net).toBeCloseTo(2594.19, 2);
  });
});
