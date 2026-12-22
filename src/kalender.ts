import { termine, type Termin } from './lib/termine';

/** Liest den Google Kalender des Nutzers über seinen claude.ai-Connector (nur lesend). */
const SERVER = 'Google Calendar', TOOL = 'list_events';
type Status = { text: string; knopf?: boolean };

const FEHLER: Record<string, Status> = {
  needs_reauth: { text: 'Google Kalender neu verbinden: claude.ai, Einstellungen, Connectors.' },
  server_not_connected: { text: 'Google Kalender ist nicht verbunden: claude.ai, Einstellungen, Connectors.' },
  selection_required: { text: 'Mehrere Google Kalender verbunden. Bitte einen auswählen.', knopf: true },
  approval_required: { text: 'Der Kalenderzugriff braucht deine Freigabe.', knopf: true },
  consent_required: { text: 'Der Kalenderzugriff braucht deine Freigabe.', knopf: true },
  not_in_manifest: { text: 'Der Kalenderzugriff ist für diese Seite nicht erlaubt.', knopf: true },
  blocked_by_policy: { text: 'Der Kalender ist hier nicht verfügbar.' },
};

export function kalender(zeige: (liste: Termin[] | null, s: Status) => void): { laden(): void } {
  let mcp: any = null, liste: Termin[] | null = null, lauf = 0;
  const h = new Date(), p = (n: number) => String(n).padStart(2, '0');
  const tag = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-01T00:00:00`;
  const anfrage = {
    startTime: tag(new Date(h.getFullYear(), h.getMonth() - 1, 1)), endTime: tag(new Date(h.getFullYear(), h.getMonth() + 13, 1)),
    timeZone: 'Europe/Berlin', orderBy: 'startTime', pageSize: 250,
  };

  async function verarbeiten(r: any) {
    const nr = ++lauf, events = [...(r.payload?.events ?? [])];
    let weiter = r.payload?.nextPageToken;
    for (let i = 0; weiter && i < 8; i++) {
      const s = await mcp.callTool(SERVER, TOOL, { ...anfrage, pageToken: weiter });
      events.push(...(s.payload?.events ?? [])); weiter = s.payload?.nextPageToken;
    }
    if (nr !== lauf) return;
    liste = termine(events);
    const um = new Date(r.cache?.storedAt ?? Date.now()).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    zeige(liste, { text: `Google Kalender, Stand ${um} Uhr` });
  }
  function fehler(e: any) {
    const f = FEHLER[e?.code];
    if (f) liste = null;                                             // ohne Berechtigung nichts weiter anzeigen
    zeige(liste, f ?? { text: liste ? 'Kalender gerade nicht erreichbar, letzter Stand.' : 'Kalender gerade nicht erreichbar.', knopf: true });
  }
  const laden = () => {
    if (!mcp) return;
    zeige(liste, { text: 'Kalender wird geladen …' });
    mcp.callTool(SERVER, TOOL, anfrage, { cache: { refresh: true } }).then(verarbeiten).catch(fehler);
  };

  (async () => {
    zeige(null, { text: 'Kalender wird geladen …' });
    mcp = await (window as any).claude?.use?.('mcp');
    if (!mcp) return zeige(null, { text: 'Termine erscheinen nur, wenn du die Seite über claude.ai öffnest.' });
    mcp.watchTool(SERVER, TOOL, anfrage, (ev: any) => { ev.type === 'data' ? verarbeiten(ev.result).catch(fehler) : fehler(ev.error); },
      { cache: { staleTime: 60_000, gcTime: 86_400_000 }, refetchInterval: 300_000 });
  })().catch(fehler);
  return { laden };
}
