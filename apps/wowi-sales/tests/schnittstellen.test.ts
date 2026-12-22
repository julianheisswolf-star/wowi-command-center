import { describe, expect, it, vi } from 'vitest';
import { ausDeals, hubspot } from '@/services/hubspot/hubspot';
import { ausGraphTermin, GRAPH_RECHTE, microsoftGraph, type GEvent } from '@/services/microsoft/graph';
import type { Hole } from '@/services/http';
import { terminart } from '@/services/terminart';

const z = (dateTime: string) => ({ dateTime, timeZone: 'UTC' });
const ev = (x: Partial<GEvent>): GEvent => ({ id: '1', subject: 'Jour fixe', start: z('2026-12-22T09:30:00.0000000'), end: z('2026-12-22T10:00:00.0000000'), ...x });
const antwort = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const token = async () => 'geheim';

describe('Outlook', () => {
  it('fordert kein Recht zum Mailversand an', () => { expect(GRAPH_RECHTE.join()).not.toMatch(/Mail\.Send|Mail\.ReadWrite/); });
  it('übernimmt Termine und lässt Abgesagtes weg', () => {
    expect(ausGraphTermin(ev({ onlineMeeting: { joinUrl: 'https://teams.microsoft.com/l/x' }, location: { displayName: 'Microsoft Teams-Besprechung' } }))).toMatchObject({ start: '2026-12-22T09:30:00.000Z', teams: 'https://teams.microsoft.com/l/x', ort: undefined, quelle: 'outlook' });
    expect(ausGraphTermin(ev({ isCancelled: true }))).toBeNull();
    expect(ausGraphTermin(ev({ responseStatus: { response: 'declined' } }))).toBeNull();
    expect(ausGraphTermin(ev({ onlineMeeting: { joinUrl: 'javascript:alert(1)' } }))?.teams).toBeUndefined();
  });
  it('legt ganztägige Termine auf den deutschen Tag', () => { expect(ausGraphTermin(ev({ isAllDay: true, start: z('2026-07-01T00:00:00'), end: z('2026-07-02T00:00:00') }))).toMatchObject({ start: '2026-06-30T22:00:00.000Z', ganztag: true }); });
  it('blättert und gibt das Token nur an Microsoft', async () => {
    const hole = vi.fn<Hole>().mockResolvedValueOnce(antwort({ value: [ev({ id: 'a' })], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/calendarView?seite=2' })).mockResolvedValueOnce(antwort({ value: [ev({ id: 'b' })] }));
    expect((await microsoftGraph(token, hole).termine('2026-12-01', '2026-12-31')).map((t) => t.id)).toEqual(['ms-a', 'ms-b']);
    expect(String(hole.mock.calls[0]![0])).toContain('startDateTime=2026-11-30T23:00:00.000Z&endDateTime=2026-12-31T23:00:00.000Z');
    const fremd = vi.fn<Hole>().mockResolvedValueOnce(antwort({ value: [], '@odata.nextLink': 'https://boese.example/x' }));
    await expect(microsoftGraph(token, fremd).termine('2026-12-01', '2026-12-31')).rejects.toThrow('Unerwartete Adresse');
    expect(fremd).toHaveBeenCalledTimes(1);
  });
  it('erklärt Fehler ohne Inhalte preiszugeben', async () => {
    const g = (s: number) => microsoftGraph(token, async () => antwort({ error: { message: 'geheim intern' } }, s)).mails();
    await expect(g(401)).rejects.toMatchObject({ art: 'anmeldung' });
    await expect(g(403)).rejects.toMatchObject({ art: 'rechte' });
    await expect(g(500)).rejects.not.toThrow(/geheim/);
    await expect(microsoftGraph(token, async () => { throw new TypeError('net'); }).mails()).rejects.toMatchObject({ art: 'netz' });
  });
});
describe('Terminart', () => {
  it('erkennt Titel, Ort und Kategorie', () => {
    expect(terminart('Rückruf Müller')).toBe('rueckruf');
    expect(terminart('Meeting', { kategorien: ['Kunde'] })).toBe('kunde');
    expect(terminart('Besprechung', { ort: 'Musterstraße 1, Nürnberg' })).toBe('aussen');
    expect(terminart('Besprechung', { ort: 'Teams', teams: true })).toBe('sonstig');
  });
});
describe('HubSpot', () => {
  const deal = (id: string, p: object) => ({ id, properties: { dealname: `D${id}`, amount: '1000', createdate: '2026-12-01T09:00:00Z', ...p } });
  it('trennt gewonnen, verloren und offen', () => {
    const d = ausDeals([deal('1', { hs_is_closed: 'true', hs_is_closed_won: 'true', closedate: '2026-12-31T23:30:00Z' }), deal('2', { hs_is_closed: 'true', hs_is_closed_won: 'false' }), deal('3', { hs_is_closed: 'false', hs_deal_stage_probability: '0.4', amount: null })]);
    expect(d.abschluesse).toMatchObject([{ id: 'hs-1', tag: '2027-01-01', umsatz: 1000 }]);
    expect(d.verloren).toBe(1);
    expect(d.angebote).toMatchObject([{ id: 'hs-3', umsatz: 0, chance: 0.4 }]);
  });
  it('liest alle Seiten', async () => {
    const hole = vi.fn<Hole>().mockResolvedValueOnce(antwort({ results: [deal('1', {})], paging: { next: { after: '9' } } })).mockResolvedValueOnce(antwort({ results: [deal('2', {})] }));
    expect((await hubspot('https://api.example.test', token, hole).deals('7', '2025-01-01')).angebote).toHaveLength(2);
    expect(JSON.parse(String(hole.mock.calls[1]![1]!.body)).after).toBe('9');
  });
});
