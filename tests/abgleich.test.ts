import { describe, expect, it } from 'vitest';
import { abgleichen, ausBestand, migrieren, zuBestand } from '../src/lib/abgleich';

describe('Abgleich Handy/PC', () => {
  it('jüngste Änderung gewinnt je Datensatz', () => {
    const r = abgleichen({ a: { u: 5, t: 'hier' }, b: { u: 1, t: 'alt' } }, { a: { u: 3, t: 'dort' }, b: { u: 9, t: 'neu' }, c: { u: 2 } });
    expect(r.neu.a.t).toBe('hier'); expect(r.neu.b.t).toBe('neu'); expect(r.neu.c).toBeDefined();
    expect(r.hochladen).toEqual(['a']);
  });
  it('lädt unberührte Beispiele nie hoch und ist danach stabil', () => {
    const r = abgleichen({ demo: { u: 0 }, eigen: { u: 1 } }, {});
    expect(r.hochladen).toEqual(['eigen']);
    expect(abgleichen(r.neu, { eigen: { u: 1 } }).hochladen).toEqual([]);
  });
  it('Gelöschtes kommt vom zweiten Gerät nicht zurück', () => {
    expect(abgleichen({ a: { u: 1, t: 'x' } }, { a: { u: 2, del: true } }).neu.a.del).toBe(true);
  });
  it('übernimmt Daten aus v1.0: Verträge und eigene Aufgaben ja, Beispiele und Vorgaben nein', () => {
    const z = migrieren({ tasks: [{ id: 1, x: false }, { id: 2, x: true }, { id: 1766000000000, x: false }],
      pay: { v2: 1, start: '2026-12-01', kist: 8, kvz: 2.18, zkf: 0.5, kind: true, ver: [{ k: 'A', voc: 100, lz: 12, ab: '2026-12' }] } });
    expect(abgleichen(zuBestand(z), {}).hochladen.sort()).toEqual(['task-1766000000000', 'task-2', 'ver-alt0-2026-12-100']);
  });
  it('Hin- und Rückweg verliert nichts und behält das pay-Objekt', () => {
    const z = migrieren({ tasks: [{ id: 8, x: false, t: 'T' }], pay: { ver: [{ k: 'A', voc: 1, lz: 1, ab: '2026-12' }] } });
    const pay = z.pay, vorher = JSON.stringify(zuBestand(z));
    ausBestand(z, zuBestand(z));
    expect(z.pay).toBe(pay); expect(JSON.stringify(zuBestand(z))).toBe(vorher);
  });
});
