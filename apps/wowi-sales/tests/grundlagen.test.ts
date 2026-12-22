import { describe, expect, it } from 'vitest';
import { arbeitstage, feiertage, istArbeitstag, ostern } from '@/domain/arbeitstage';
import { begruessung, countdown, euro, euroKurz, liesZahl, prozent, zahl } from '@/domain/format';
import { spanne, tagVon, uhrzeit, vonBerlin, vorherige } from '@/domain/zeit';
import { AZ } from './hilfe';


describe('Zeit in Berlin', () => {
  it('rechnet Winter- und Sommerzeit', () => {
    expect(uhrzeit(new Date('2026-12-22T12:10:00Z'))).toBe('13:10');
    expect(uhrzeit(new Date('2026-07-01T12:10:00Z'))).toBe('14:10');
    expect(tagVon(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01');
  });
  it('stimmt an den Umstellungstagen', () => {
    expect(vonBerlin('2026-03-29', '01:30').toISOString()).toBe('2026-03-29T00:30:00.000Z');
    expect(vonBerlin('2026-03-29', '03:30').toISOString()).toBe('2026-03-29T01:30:00.000Z');
    expect(vonBerlin('2026-10-25', '04:00').toISOString()).toBe('2026-10-25T03:00:00.000Z');
  });
  it('gleicht der Zeitzonendatenbank über ein ganzes Jahr', () => {
    const f = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' });
    for (let ms = Date.UTC(2027, 0, 1); ms < Date.UTC(2028, 0, 1); ms += 3_600_000 * 5) { const d = new Date(ms); expect(`${tagVon(d)} ${uhrzeit(d)}`).toBe(f.format(d)); }
  });
  it('bildet Zeiträume, auch über den Jahreswechsel', () => {
    expect(spanne('woche', '2026-12-31')).toEqual({ von: '2026-12-28', bis: '2027-01-03' });
    expect(spanne('quartal', '2026-12-22')).toEqual({ von: '2026-10-01', bis: '2026-12-31' });
    expect(vorherige('monat', spanne('monat', '2027-01-10'))).toEqual({ von: '2026-12-01', bis: '2026-12-31' });
    expect(vorherige('frei', { von: '2026-12-11', bis: '2026-12-20' })).toEqual({ von: '2026-12-01', bis: '2026-12-10' });
  });
});

describe('Feiertage und Arbeitstage', () => {
  it('kennt Ostern', () => { expect([2024, 2025, 2026, 2027, 2038].map(ostern)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']); });
  it('unterscheidet die Bundesländer', () => {
    expect(feiertage(2026, 'BY')['2026-06-04']).toBe('Fronleichnam');
    expect(feiertage(2026, 'BE')['2026-06-04']).toBeUndefined();
    expect(feiertage(2026, 'SN')['2026-11-18']).toBe('Buß- und Bettag');
    expect(Object.keys(feiertage(2026, 'BY'))).toHaveLength(13);
  });
  it('lässt Wochenende, Feiertag und Urlaub aus', () => {
    expect(arbeitstage(spanne('monat', '2026-12-01'), AZ)).toHaveLength(22);
    const mitUrlaub = { ...AZ, urlaub: [{ id: 'u', von: '2026-12-28', bis: '2026-12-31' }] };
    expect(arbeitstage(spanne('monat', '2026-12-01'), mitUrlaub)).toHaveLength(18);
    expect(istArbeitstag('2026-12-24', AZ)).toBe(true);
    expect(istArbeitstag('2026-12-24', { ...AZ, heiligabendFrei: true })).toBe(false);
  });
});

describe('Deutsche Formate', () => {
  it('schreibt Zahlen', () => {
    expect(zahl(1234567.891, 2)).toBe('1.234.567,89');
    expect(euro(95000)).toBe('95.000\u00a0€');
    expect(euro(-0.2)).toBe('0\u00a0€');
    expect(euroKurz(1_250_000)).toBe('1,25\u00a0Mio.\u00a0€');
    expect(euroKurz(1_000_000)).toBe('1\u00a0Mio.\u00a0€');
    expect(euroKurz(10_000_000)).toBe('10\u00a0Mio.\u00a0€');
    expect(prozent(0.95)).toBe('95\u00a0%');
  });
  it('liest Eingaben', () => {
    expect(liesZahl('10.000.000')).toBe(10_000_000);
    expect(liesZahl('1.250,50 €')).toBe(1250.5);
    expect(liesZahl('0,8')).toBe(0.8);
    expect(liesZahl('1.5')).toBe(1.5);
    for (const x of ['', 'abc', '1,2,3', '-']) expect(liesZahl(x)).toBeNull();
  });
  it('nennt Countdown und Gruß', () => {
    expect(countdown(25 * 60_000)).toBe('in 25 Min.');
    expect(countdown(80 * 60_000)).toBe('in 1 Std. 20 Min.');
    expect(countdown(-1)).toBe('läuft');
    expect([6, 13, 19].map(begruessung)).toEqual(['Guten Morgen', 'Guten Tag', 'Guten Abend']);
  });
});
