import * as Calendar from 'expo-calendar';
import type { Termin } from '@/domain/typen';
import { plusTage, vonBerlin, type Tag } from '@/domain/zeit';
import { DienstFehler } from './http';
import { terminart } from './terminart';

/**
 * Liest den Kalender des iPhones. Ist das Outlook-Konto unter Einstellungen > Apps > Kalender > Accounts eingerichtet,
 * sind die Outlook-Termine hier dabei, ohne eigene App-Freigabe bei Microsoft.
 */
export const verfuegbar = true;
export interface KalenderInfo { id: string; titel: string; konto: string; farbe?: string; schreibbar: boolean }

export async function erlaube(): Promise<boolean> { return (await Calendar.requestCalendarPermissions()).granted; }
export async function kalender(): Promise<KalenderInfo[]> {
  return (await Calendar.getCalendars(Calendar.EntityTypes.EVENT)).map((k) => ({ id: k.id, titel: k.title ?? 'Kalender', konto: k.source?.name ?? '', farbe: k.color, schreibbar: k.allowsModifications }));
}
const TEAMS = /https:\/\/teams\.(?:microsoft|live)\.com\/[^\s<>"]+/i;
const iso = (d: string | Date) => new Date(d).toISOString();

export async function termine(ids: string[], von: Tag, bis: Tag): Promise<Termin[]> {
  if (!ids.length) return [];
  if (!(await Calendar.getCalendarPermissions()).granted) throw new DienstFehler('rechte', 'Der Kalenderzugriff ist ausgeschaltet. Bitte in den iPhone-Einstellungen erlauben.');
  const e = await Calendar.listEvents(ids, vonBerlin(von), vonBerlin(plusTage(bis, 1)));
  return e.filter((x) => x.status !== 'canceled').map((x): Termin => {
    const teams = `${x.url ?? ''} ${x.location ?? ''} ${x.notes ?? ''}`.match(TEAMS)?.[0], titel = x.title?.trim() || 'Ohne Titel', ort = x.location && !TEAMS.test(x.location) && !/^microsoft teams/i.test(x.location) ? x.location : undefined;
    return { id: `ios-${x.id}-${iso(x.startDate)}`, quelle: 'iphone', art: terminart(titel, { teams: !!teams, ort }), titel, start: iso(x.startDate), ende: iso(x.endDate), ganztag: x.allDay || undefined, ort, teams };
  });
}
/** Schreibt einen Termin in den gewählten iPhone-Kalender. Nur nach ausdrücklicher Bestätigung aufrufen. */
export async function schreibe(kalenderId: string, t: Omit<Termin, 'id' | 'quelle'>): Promise<void> {
  const k = await Calendar.ExpoCalendar.get(kalenderId);
  await k.createEvent({ title: [t.titel, t.firma].filter(Boolean).join(', '), startDate: new Date(t.start), endDate: new Date(t.ende), location: t.ort, notes: t.notiz, timeZone: 'Europe/Berlin' });
}
