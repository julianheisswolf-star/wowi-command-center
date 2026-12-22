import type { Aufgabe, Mail, Termin } from '@/domain/typen';
import { plusTage, tagVon, vonBerlin, type Tag } from '@/domain/zeit';
import { jsonClient, type Hole, type TokenQuelle } from '../http';
import { terminart } from '../terminart';

/** Nur Leserechte, dazu Schreiben im Kalender. Kein Mail.Send: Die App kann keine E-Mails verschicken. */
export const GRAPH_RECHTE = ['openid', 'profile', 'offline_access', 'User.Read', 'Calendars.ReadWrite', 'Mail.Read', 'Tasks.Read'];

interface GZeit { dateTime: string; timeZone: string }
export interface GEvent {
  id: string; subject?: string | null; bodyPreview?: string; isAllDay?: boolean; isCancelled?: boolean; start: GZeit; end: GZeit;
  location?: { displayName?: string }; onlineMeeting?: { joinUrl?: string } | null; organizer?: { emailAddress?: { name?: string } };
  attendees?: { emailAddress?: { name?: string }; type?: string }[]; responseStatus?: { response?: string }; categories?: string[];
}
interface GMail { id: string; subject?: string | null; bodyPreview?: string; from?: { emailAddress?: { name?: string; address?: string } }; receivedDateTime: string; isRead: boolean; webLink?: string }
interface GTodo { id: string; title: string; importance: 'low' | 'normal' | 'high'; status: string; dueDateTime?: GZeit; completedDateTime?: GZeit }
interface Seite<T> { value: T[]; '@odata.nextLink'?: string }

const utc = (z: GZeit) => new Date(`${z.dateTime.replace(/(\.\d{3})\d*$/, '$1').replace(/Z$/, '')}Z`).toISOString();
const nurHttps = (u?: string) => (u && /^https:\/\//i.test(u) ? u : undefined);

export function ausGraphTermin(e: GEvent): Termin | null {
  if (e.isCancelled || e.responseStatus?.response === 'declined') return null;
  const teams = nurHttps(e.onlineMeeting?.joinUrl), ort = e.location?.displayName || undefined, titel = e.subject?.trim() || 'Ohne Titel';
  // Ganztägige Termine liefert Graph als Mitternacht ohne Zeitzone. Sie gelten in deutscher Zeit.
  const start = e.isAllDay ? vonBerlin(e.start.dateTime.slice(0, 10)).toISOString() : utc(e.start);
  const ende = e.isAllDay ? vonBerlin(e.end.dateTime.slice(0, 10)).toISOString() : utc(e.end);
  return { id: `ms-${e.id}`, quelle: 'outlook', art: terminart(titel, { teams: !!teams, ort, kategorien: e.categories }), titel, person: e.organizer?.emailAddress?.name, start, ende, ganztag: e.isAllDay || undefined, ort: teams && ort && /teams/i.test(ort) ? undefined : ort, teams };
}
export const ausGraphMail = (m: GMail): Mail => ({ id: `ms-${m.id}`, quelle: 'outlook', von: m.from?.emailAddress?.name || m.from?.emailAddress?.address || 'Unbekannt', betreff: m.subject?.trim() || 'Ohne Betreff', vorschau: m.bodyPreview, zeit: m.receivedDateTime, gelesen: m.isRead, link: nurHttps(m.webLink) });
export const ausGraphAufgabe = (t: GTodo, heute: Tag): Aufgabe => ({ id: `ms-${t.id}`, quelle: 'outlook', titel: t.title, prio: t.importance === 'high' ? 'hoch' : t.importance === 'low' ? 'niedrig' : 'mittel', faellig: t.dueDateTime?.dateTime.slice(0, 10) ?? heute });

export function microsoftGraph(token: TokenQuelle, hole?: Hole) {
  const ruf = jsonClient('https://graph.microsoft.com/v1.0', token, hole);
  async function alle<T>(pfad: string, kopf?: Record<string, string>, grenze = 10): Promise<T[]> {
    const liste: T[] = [];
    let naechste: string | undefined = pfad;
    for (let i = 0; naechste && i < grenze; i++) { const s: Seite<T> = await ruf<Seite<T>>(naechste, { kopf }); liste.push(...s.value); naechste = s['@odata.nextLink']; }
    return liste;
  }
  return {
    async termine(von: Tag, bis: Tag): Promise<Termin[]> {
      const p = `startDateTime=${vonBerlin(von).toISOString()}&endDateTime=${vonBerlin(plusTage(bis, 1)).toISOString()}&$top=100&$orderby=start/dateTime&$select=id,subject,isAllDay,isCancelled,start,end,location,onlineMeeting,organizer,responseStatus,categories`;
      return (await alle<GEvent>(`/me/calendarView?${p}`, { Prefer: 'outlook.timezone="UTC"' })).flatMap((e) => ausGraphTermin(e) ?? []);
    },
    mails: async (anzahl = 10) => (await ruf<Seite<GMail>>(`/me/mailFolders/inbox/messages?$top=${anzahl}&$orderby=receivedDateTime desc&$select=id,subject,bodyPreview,from,receivedDateTime,isRead,webLink`)).value.map(ausGraphMail),
    async aufgaben(): Promise<Aufgabe[]> {
      const heute = tagVon(new Date());
      const listen = await alle<{ id: string }>('/me/todo/lists');
      const je = await Promise.all(listen.slice(0, 10).map((l) => alle<GTodo>(`/me/todo/lists/${encodeURIComponent(l.id)}/tasks?$filter=status ne 'completed'&$top=50`, undefined, 2)));
      return je.flat().map((t) => ausGraphAufgabe(t, heute));
    },
    /** Schreibt in den Outlook-Kalender. Nur nach ausdrücklicher Bestätigung im Formular aufrufen. */
    async neuerTermin(t: Omit<Termin, 'id' | 'quelle'>, mitTeams: boolean): Promise<Termin | null> {
      const z = (iso: string) => ({ dateTime: iso.replace(/Z$/, ''), timeZone: 'UTC' });
      return ausGraphTermin(await ruf<GEvent>('/me/events', { methode: 'POST', kopf: { Prefer: 'outlook.timezone="UTC"' }, body: {
        subject: [t.titel, t.firma].filter(Boolean).join(', '), start: z(t.start), end: z(t.ende), ...(t.ort ? { location: { displayName: t.ort } } : {}),
        ...(t.notiz ? { body: { contentType: 'text', content: t.notiz } } : {}), ...(mitTeams ? { isOnlineMeeting: true, onlineMeetingProvider: 'teamsForBusiness' } : {}),
      } }));
    },
  };
}
