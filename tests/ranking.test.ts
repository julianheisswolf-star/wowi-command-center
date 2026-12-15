import { describe, expect, it } from 'vitest';
import markt from '../src/data/markt.json';
import { top20 } from '../src/lib/ranking';

describe('Top 20', () => {
  const t = top20(markt);
  it('liefert höchstens 20 Firmen mit lückenlosen Rängen', () => {
    expect(t.length).toBeLessThanOrEqual(20);
    t.forEach((c, i) => expect(c.rang).toBe(i + 1));
  });
  it('ist absteigend nach Score sortiert, Scores 0–100', () => {
    for (let i = 1; i < t.length; i++) expect(t[i - 1].score).toBeGreaterThanOrEqual(t[i].score);
    t.forEach((c) => { expect(c.score).toBeGreaterThanOrEqual(0); expect(c.score).toBeLessThanOrEqual(100); });
  });
  it('liegt komplett in Julians PLZ-Gebieten', () => {
    const ok = /^(3[4-6]|6[0-5]|9[0-2]|9[5-9])/;
    t.forEach((c) => expect(c.ort).toMatch(ok));
  });
});
