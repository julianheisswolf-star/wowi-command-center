import { describe, expect, it } from 'vitest';
import { termine } from '../src/lib/termine';

const e = (o: object) => ({ summary: 'Test', status: 'confirmed', start: { dateTime: '2027-01-12T10:00:00' }, end: { dateTime: '2027-01-12T11:00:00' }, ...o });
describe('Termine aus Google Kalender', () => {
  it('Uhrzeit, Ort und Online-Termine', () => {
    expect(termine([e({ location: 'Kassel' })])[0]).toMatchObject({ d: '2027-01-12', t: '10:00', bis: '11:00', c: 'Kassel' });
    expect(termine([e({ location: 'https://x.de/a' })])[0].c).toBe('Online');
  });
  it('ganztägig mit exklusivem Ende, mehrtägig je Tag', () => {
    expect(termine([e({ start: { date: '2026-12-25' }, end: { date: '2026-12-26' } })]).map((t) => t.d)).toEqual(['2026-12-25']);
    expect(termine([e({ start: { date: '2026-12-30' }, end: { date: '2027-01-02' } })]).map((t) => t.d)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });
  it('lässt Abgesagtes, Abgelehntes und Kaputtes weg', () => {
    expect(termine([e({ status: 'cancelled' }), e({ attendees: [{ self: true, responseStatus: 'declined' }] }), e({ start: {} })])).toEqual([]);
    expect(termine(undefined as any)).toEqual([]);
  });
  it('nimmt nur https-Links', () => { expect(termine([e({ htmlLink: 'javascript:alert(1)' })])[0].link).toBe(''); });
});
