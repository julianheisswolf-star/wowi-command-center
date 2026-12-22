/** Wandelt Einträge des Google-Kalender-Connectors (list_events) in Termine je Tag um. */
export interface Termin { d: string; t: string; bis: string; ti: string; c: string; link: string }

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** t = '' heißt ganztägig. Mehrtägige Termine erscheinen an jedem Tag, abgesagte und abgelehnte gar nicht. */
export function termine(events: any[]): Termin[] {
  const aus: Termin[] = [];
  for (const e of events ?? []) {
    if (e?.status === 'cancelled' || e?.attendees?.some((a: any) => a.self && a.responseStatus === 'declined')) continue;
    const ort = String(e.location ?? '');
    const basis = {
      ti: String(e.summary ?? '').trim() || 'Ohne Titel',
      c: ort && !/^https?:/.test(ort) ? ort : e.conferenceData?.solutionName || (ort ? 'Online' : ''),
      link: /^https:\/\//.test(e.htmlLink ?? '') ? e.htmlLink : '',
    };
    const ganz = !!e.start?.date;
    const von = ganz ? new Date(e.start.date + 'T00:00:00') : new Date(e.start?.dateTime);
    const ende = ganz ? new Date((e.end?.date ?? e.start.date) + 'T00:00:00') : new Date(e.end?.dateTime ?? e.start?.dateTime);
    if (isNaN(+von) || isNaN(+ende)) continue;
    const letzter = new Date(Math.max(+von, +ende - 1));             // Ende ist exklusiv
    for (let tag = new Date(von.getFullYear(), von.getMonth(), von.getDate()), i = 0; tag <= letzter && i < 60; tag.setDate(tag.getDate() + 1), i++) {
      const erster = iso(tag) === iso(von), schluss = iso(tag) === iso(letzter);
      aus.push({ ...basis, d: iso(tag), t: ganz || !erster ? '' : hm(von), bis: ganz ? '' : schluss ? hm(ende) : '24:00' });
    }
  }
  return aus.sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t));
}
