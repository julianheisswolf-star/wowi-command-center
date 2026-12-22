import * as AuthSession from 'expo-auth-session';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { useStore } from '@/store';
import { DienstFehler } from '../http';
import { sicher } from '../sicher';
import { GRAPH_RECHTE } from './graph';

const SCHLUESSEL = 'wowi.graph.token';
interface Ablage { zugriff: string; erneuern?: string; bis: number }

export const RUECKKEHR = 'wowisales://auth';
/** Expo Go kann die feste Rückkehradresse der App nicht annehmen. Die Anmeldung braucht den eigenen Build. */
export const anmeldungMoeglich = () => Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

const orte = (mandant: string) => { const b = `https://login.microsoftonline.com/${encodeURIComponent(mandant)}/oauth2/v2.0`; return { authorizationEndpoint: `${b}/authorize`, tokenEndpoint: `${b}/token` }; };
const lies = async (): Promise<Ablage | null> => { const s = await sicher.lies(SCHLUESSEL); return s ? (JSON.parse(s) as Ablage) : null; };
const lege = (t: AuthSession.TokenResponse, alt?: string) => sicher.schreibe(SCHLUESSEL, JSON.stringify({ zugriff: t.accessToken, erneuern: t.refreshToken ?? alt, bis: (t.issuedAt + (t.expiresIn ?? 3600)) * 1000 } satisfies Ablage));

/** OAuth mit PKCE über den Systembrowser. Es gibt kein Client-Geheimnis in der App. */
export async function anmelden(): Promise<boolean> {
  const { mandant, clientId } = useStore.getState().einstellungen.graph;
  if (!mandant || !clientId) throw new DienstFehler('anmeldung', 'Mandant und Anwendungs-ID fehlen noch.');
  const anfrage = new AuthSession.AuthRequest({ clientId, redirectUri: RUECKKEHR, scopes: GRAPH_RECHTE, usePKCE: true, responseType: AuthSession.ResponseType.Code });
  const antwort = await anfrage.promptAsync(orte(mandant));
  if (antwort.type === 'cancel' || antwort.type === 'dismiss') return false;
  if (antwort.type !== 'success' || !antwort.params['code']) throw new DienstFehler('anmeldung', 'Microsoft hat die Anmeldung abgelehnt. Meist fehlt die Freigabe durch die IT.');
  await lege(await AuthSession.exchangeCodeAsync({ clientId, code: antwort.params['code'], redirectUri: RUECKKEHR, extraParams: { code_verifier: anfrage.codeVerifier ?? '' } }, orte(mandant)));
  return true;
}

let laeuft: Promise<string> | null = null;
export async function token(): Promise<string> {
  const a = await lies();
  if (!a) throw new DienstFehler('anmeldung', 'Outlook ist nicht verbunden.');
  if (a.bis > Date.now() + 60_000) return a.zugriff;
  // Nur eine Erneuerung gleichzeitig, sonst entwertet die zweite das neue Token.
  laeuft ??= (async () => {
    const { mandant, clientId } = useStore.getState().einstellungen.graph;
    if (!a.erneuern) throw new DienstFehler('anmeldung', 'Die Anmeldung ist abgelaufen. Bitte neu verbinden.');
    try { const t = await AuthSession.refreshAsync({ clientId, refreshToken: a.erneuern, scopes: GRAPH_RECHTE }, orte(mandant)); await lege(t, a.erneuern); return t.accessToken; }
    catch { throw new DienstFehler('anmeldung', 'Die Anmeldung konnte nicht erneuert werden.'); }
  })().finally(() => { laeuft = null; });
  return laeuft;
}
export const verbunden = async () => !!(await lies());
export const abmelden = () => sicher.loesche(SCHLUESSEL);
