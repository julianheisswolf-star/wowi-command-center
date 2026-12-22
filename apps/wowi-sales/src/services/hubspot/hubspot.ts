import type { Abschluss, Angebot } from '@/domain/typen';
import { tagVon } from '@/domain/zeit';
import { jsonClient, type Hole, type TokenQuelle } from '../http';

/**
 * HubSpot ist die führende Quelle für Vertriebsdaten. Die App liest nur.
 *
 * HubSpot verlangt beim Token-Tausch ein Client-Geheimnis, das nicht in eine App gehört. Deshalb spricht die App
 * mit einem kleinen eigenen Server (EXPO_PUBLIC_BACKEND_URL), der das Geheimnis hält und Anfragen unter /hubspot weiterreicht.
 */
export interface HDeal { id: string; properties: { dealname?: string | null; amount?: string | null; closedate?: string | null; createdate?: string | null; hs_is_closed?: string | null; hs_is_closed_won?: string | null; hs_deal_stage_probability?: string | null; notes_last_contacted?: string | null } }
interface HSeite<T> { results: T[]; paging?: { next?: { after: string } } }
export interface HubSpotDaten { abschluesse: Abschluss[]; angebote: Angebot[]; verloren: number }

export function ausDeals(deals: HDeal[]): HubSpotDaten {
  const d: HubSpotDaten = { abschluesse: [], angebote: [], verloren: 0 };
  for (const { id, properties: p } of deals) {
    const umsatz = Number(p.amount ?? 0) || 0, firma = p.dealname?.trim() || 'Ohne Namen';
    const tag = (x?: string | null) => (x && !Number.isNaN(Date.parse(x)) ? tagVon(new Date(x)) : undefined);
    if (p.hs_is_closed_won === 'true') { const t = tag(p.closedate); if (t) d.abschluesse.push({ id: `hs-${id}`, quelle: 'hubspot', tag: t, firma, sparte: 'Strom + Gas', umsatz }); }
    else if (p.hs_is_closed === 'true') d.verloren++;
    else { const e = tag(p.createdate) ?? tagVon(new Date()); d.angebote.push({ id: `hs-${id}`, quelle: 'hubspot', firma, umsatz, chance: Math.min(1, Math.max(0, Number(p.hs_deal_stage_probability ?? 0) || 0)), erstellt: e, letzterKontakt: tag(p.notes_last_contacted) ?? e, entscheidungBis: tag(p.closedate) }); }
  }
  return d;
}

export function hubspot(basis: string, token: TokenQuelle, hole?: Hole) {
  const ruf = jsonClient(basis, token, hole);
  return {
    async deals(inhaberId: string, ab: string): Promise<HubSpotDaten> {
      const liste: HDeal[] = [];
      let after: string | undefined;
      do {
        const s: HSeite<HDeal> = await ruf('/hubspot/crm/v3/objects/deals/search', { methode: 'POST', body: {
          filterGroups: [{ filters: [{ propertyName: 'hubspot_owner_id', operator: 'EQ', value: inhaberId }, { propertyName: 'createdate', operator: 'GTE', value: ab }] }],
          properties: ['dealname', 'amount', 'closedate', 'createdate', 'hs_is_closed', 'hs_is_closed_won', 'hs_deal_stage_probability', 'notes_last_contacted'], limit: 100, ...(after ? { after } : {}),
        } });
        liste.push(...s.results); after = s.paging?.next?.after;
      } while (after && liste.length < 5000);
      return ausDeals(liste);
    },
  };
}
export const backendUrl = process.env['EXPO_PUBLIC_BACKEND_URL'] ?? '';
