import type { Terminart } from '@/domain/typen';

/** Ordnet fremde Kalendereinträge einer Terminart zu. Kategorien in Outlook gehen vor Wörtern im Titel. */
export function terminart(titel: string, o: { teams?: boolean; ort?: string; kategorien?: string[]; geburtstag?: boolean } = {}): Terminart {
  const suche = (text: string): Terminart | null =>
    /geburtstag/i.test(text) ? 'geburtstag' : /rückruf|rueckruf|callback/i.test(text) ? 'rueckruf' : /wiedervorlage|\bwv\b/i.test(text) ? 'wiedervorlage'
      : /erinnerung|reminder/i.test(text) ? 'erinnerung' : /außendienst|aussendienst|vor ort/i.test(text) ? 'aussen' : /kunde|termin mit|erstgespräch|beratung/i.test(text) ? 'kunde' : null;
  return (o.geburtstag ? 'geburtstag' : null) ?? suche((o.kategorien ?? []).join(' ')) ?? suche(titel) ?? (o.ort && !o.teams && !/teams|zoom|online|telefon/i.test(o.ort) ? 'aussen' : 'sonstig');
}
