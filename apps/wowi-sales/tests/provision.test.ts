import { describe, expect, it } from 'vitest';
import { MODELL_AUFTRAG as P, MODELL_DREI_STUFEN as R, naechsteStufe, provisionAuf, provisionFuer, pruefeModell, rechne, satzBei } from '@/domain/provision';

describe('Progressive Staffel 6 % / 8 %', () => {
  it('rechnet das Beispiel und die Grenze', () => {
    expect(provisionAuf(95_000, P)).toBe(5_700);
    expect(provisionAuf(1_499_999, P)).toBe(89_999.94);
    expect(provisionAuf(1_500_000, P)).toBe(90_000);
    expect(provisionAuf(1_500_001, P)).toBe(90_000.08);
    expect(provisionAuf(1_600_000, P)).toBe(98_000);
    expect([1_499_999.99, 1_500_000].map((u) => satzBei(u, P))).toEqual([6, 8]);
  });
  it('teilt einen Abschluss über die Grenze', () => { expect(provisionFuer(1_450_000, 100_000, P)).toBe(3_000 + 4_000); });
  it('ergibt in Teilen dasselbe wie am Stück', () => {
    let u = 0, summe = 0;
    for (let i = 0; i < 40; i++) { summe += provisionFuer(u, 51_234.56, P); u += 51_234.56; }
    expect(summe).toBeCloseTo(provisionAuf(u, P), 1);
  });
});
describe('Rückwirkende Staffel 6 / 7 / 8 %', () => {
  it('hebt den ganzen Jahresumsatz an', () => {
    expect(provisionAuf(999_999, R)).toBe(59_999.94);
    expect(provisionAuf(1_000_000, R)).toBe(70_000);
    expect(provisionAuf(1_600_000, R)).toBe(128_000);
  });
  it('enthält die Nachzahlung beim Stufensprung', () => { expect(provisionFuer(990_000, 20_000, R)).toBe(70_700 - 59_400); });
});
describe('Stufen und Prüfung', () => {
  it('nennt die nächste Stufe', () => {
    expect(naechsteStufe(750_000, P)).toEqual({ ziel: { ab: 1_500_000, satz: 8 }, fehlt: 750_000, anteil: 0.5 });
    expect(naechsteStufe(1_250_000, R)?.anteil).toBe(0.5);
    expect(naechsteStufe(1_500_000, P)).toBeNull();
  });
  it('weist unbrauchbare Modelle ab', () => {
    expect(pruefeModell(P)).toBeNull();
    expect(pruefeModell({ modus: 'progressiv', stufen: [] })).not.toBeNull();
    expect(pruefeModell({ modus: 'progressiv', stufen: [{ ab: 100, satz: 6 }] })).not.toBeNull();
    expect(pruefeModell({ modus: 'progressiv', stufen: [{ ab: 0, satz: 6 }, { ab: 0, satz: 8 }] })).not.toBeNull();
  });
  it('kein Umsatz, keine Provision', () => { expect(provisionAuf(0, P)).toBe(0); expect(provisionAuf(-5, R)).toBe(0); });
});
describe('Provisionsrechner', () => {
  const e = { stromKwh: 6_000_000, gasKwh: 4_000_000, centProKwh: 1, satz: 6, laufzeitJahre: 3, basis: 'jahr' as const };
  it('rechnet 10 Mio. kWh aus dem Auftrag', () => { expect(rechne(e)).toEqual({ jahresumsatz: 100_000, vertragswert: 300_000, provision: 6_000 }); });
  it('kann auf den ganzen Vertrag rechnen', () => { expect(rechne({ ...e, basis: 'vertrag' }).provision).toBe(18_000); });
});
