/** Kleiner JSON-Client. Fehlertexte enthalten nie Token, Adressen mit Parametern oder Inhalte. */
export type TokenQuelle = () => Promise<string>;
export type Hole = (url: string, init?: RequestInit) => Promise<Response>;
export class DienstFehler extends Error {
  constructor(readonly art: 'anmeldung' | 'rechte' | 'grenze' | 'netz' | 'dienst', text: string, readonly status?: number) { super(text); this.name = 'DienstFehler'; }
}
export function jsonClient(basis: string, token: TokenQuelle, hole: Hole = fetch) {
  return async function ruf<T>(pfad: string, opt: { methode?: 'GET' | 'POST'; body?: unknown; kopf?: Record<string, string> } = {}): Promise<T> {
    const url = (pfad.startsWith('https://') ? pfad : basis + pfad).replace(/ /g, '%20');
    // Folgeseiten kommen als ganze Adresse vom Dienst. Das Token geht nur an den erwarteten Host.
    if (new URL(url).origin !== new URL(basis).origin) throw new DienstFehler('dienst', 'Unerwartete Adresse vom Dienst.');
    let r: Response;
    try {
      r = await hole(url, { method: opt.methode ?? 'GET', headers: { Authorization: `Bearer ${await token()}`, Accept: 'application/json', ...(opt.body ? { 'Content-Type': 'application/json' } : {}), ...opt.kopf }, body: opt.body ? JSON.stringify(opt.body) : undefined });
    } catch (e) { if (e instanceof DienstFehler) throw e; throw new DienstFehler('netz', 'Keine Verbindung. Es werden die zuletzt geladenen Daten gezeigt.'); }
    if (r.ok) return (r.status === 204 ? undefined : await r.json()) as T;
    if (r.status === 401) throw new DienstFehler('anmeldung', 'Die Anmeldung ist abgelaufen. Bitte neu verbinden.', 401);
    if (r.status === 403) throw new DienstFehler('rechte', 'Dafür fehlt die Berechtigung. Die IT muss den Zugriff freigeben.', 403);
    if (r.status === 429) throw new DienstFehler('grenze', 'Zu viele Anfragen. Bitte in einer Minute erneut versuchen.', 429);
    throw new DienstFehler('dienst', `Der Dienst antwortet mit Fehler ${r.status}.`, r.status);
  };
}
