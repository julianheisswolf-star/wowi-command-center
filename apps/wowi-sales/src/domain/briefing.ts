import { euro, prozent } from './format';
import type { Provisionsmodell } from './provision';
import { provisionFuer } from './provision';
import type { Zielstand } from './status';
import type { Angebot, Aufgabe, Tageswerte, Termin, Ziele } from './typen';
import { abstand, tagVon, type Tag } from './zeit';

const ZAHL = ['keine', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const wort = (n: number, einzahl: string, mehrzahl: string) => `${n === 1 ? (einzahl.endsWith('e') ? 'eine' : 'ein') : (ZAHL[n] ?? String(n))} ${n === 1 ? einzahl : mehrzahl}`;
const PRIO = { hoch: 0, mittel: 1, niedrig: 2 } as const;

/** Reihenfolge für den Tag: Überfälliges vor Heutigem, darin nach Priorität. */
export const priorisiert = (a: Aufgabe[], heute: Tag) =>
  a.filter((x) => !x.erledigtAm && x.faellig <= heute).sort((x, y) => PRIO[x.prio] - PRIO[y.prio] || x.faellig.localeCompare(y.faellig) || x.titel.localeCompare(y.titel));

export interface Gefahr { angebot: Angebot; grund: string }
export function gefaehrdet(angebote: Angebot[], heute: Tag): Gefahr[] {
  return angebote.flatMap((o): Gefahr[] => {
    const still = abstand(o.letzterKontakt, heute);
    const rest = o.entscheidungBis ? abstand(heute, o.entscheidungBis) : null;
    if (rest !== null && rest < 0) return [{ angebot: o, grund: `Entscheidung ist seit ${-rest} ${rest === -1 ? 'Tag' : 'Tagen'} überfällig` }];
    if (still >= 14) return [{ angebot: o, grund: `seit ${still} Tagen kein Kontakt` }];
    if (rest !== null && rest <= 3 && still >= 4) return [{ angebot: o, grund: `Entscheidung ${rest === 0 ? 'heute' : `in ${rest} ${rest === 1 ? 'Tag' : 'Tagen'}`}, letzter Kontakt vor ${still} Tagen` }];
    return [];
  }).sort((a, b) => b.angebot.umsatz * b.angebot.chance - a.angebot.umsatz * a.angebot.chance);
}

export interface Lage {
  gruss: string; vorname: string; heute: Tag; termine: Termin[]; aufgaben: Aufgabe[]; angebote: Angebot[];
  monat: Zielstand; tag: Tageswerte; ziele: Ziele; modell: Provisionsmodell; jahresumsatz: number;
}

export function morgenbriefing(l: Lage): string {
  const heute = l.termine.filter((t) => tagVon(new Date(t.start)) === l.heute && !t.erledigt);
  const kunden = heute.filter((t) => t.art === 'kunde' || t.art === 'aussen').length;
  const rueckrufe = heute.filter((t) => t.art === 'rueckruf').length;
  const teile = [kunden && wort(kunden, 'Kundentermin', 'Kundentermine'), rueckrufe && wort(rueckrufe, 'Rückruf', 'Rückrufe')].filter(Boolean);
  const anzahl = kunden + rueckrufe;
  const tag = anzahl ? `Heute ${anzahl === 1 ? 'steht' : 'stehen'} ${teile.join(' und ')} an.` : 'Heute steht kein Kundentermin an. Gute Gelegenheit für Neukunden.';
  const ziel = l.monat.ziel <= 0 ? '' : l.monat.fehlt > 0 ? ` Für dein Monatsziel fehlen dir noch ${euro(l.monat.fehlt)} Umsatz.` : ' Dein Monatsziel ist erreicht.';
  return `${l.gruss}, ${l.vorname}. ${tag}${ziel}`;
}

export function tagesabschluss(l: Lage): string {
  const erledigt = l.aufgaben.filter((a) => a.erledigtAm === l.heute).length;
  const offen = priorisiert(l.aufgaben, l.heute).length;
  const t = l.tag;
  return `Du hast heute ${wort(t.unternehmen, 'Unternehmen', 'Unternehmen')} kontaktiert, ${wort(t.entscheider, 'Entscheider', 'Entscheider')} erreicht und ${wort(t.vereinbart, 'Termin', 'Termine')} vereinbart. ${erledigt ? `${erledigt === 1 ? 'Eine Aufgabe ist' : `${erledigt} Aufgaben sind`} erledigt, ` : ''}${offen === 0 ? 'nichts bleibt liegen.' : `${offen === 1 ? 'eine bleibt' : `${offen} bleiben`} offen.`}`;
}

export function zielanalyse(l: Lage): string {
  const m = l.monat;
  if (m.ziel <= 0) return 'Für diesen Monat ist kein Ziel hinterlegt.';
  if (m.fehlt === 0) return `Ziel erreicht: ${prozent(m.erreicht)}. Alles Weitere geht oben drauf.`;
  const tempo = m.tempo === null ? 'Der Monat beginnt gerade erst.' : `Du liegst bei ${prozent(m.tempo)} deines Solls bis heute.`;
  return m.proTag === null ? `${tempo} In diesem Monat ist kein Arbeitstag mehr übrig, es fehlen ${euro(m.fehlt)}.` : `${tempo} Nötig sind noch ${euro(m.proTag)} pro Arbeitstag an ${m.tageRest === 1 ? 'einem Tag' : `${m.tageRest} Tagen`}.`;
}

export function empfehlungen(l: Lage): string[] {
  const liste: string[] = [];
  const g = gefaehrdet(l.angebote, l.heute)[0];
  if (g) liste.push(`Zuerst ${g.angebot.firma} anrufen: ${g.grund}. Es geht um ${euro(provisionFuer(l.jahresumsatz, g.angebot.umsatz, l.modell))} Provision.`);
  const deckt = [...l.angebote].filter((o) => l.monat.fehlt > 0 && o.umsatz >= l.monat.fehlt).sort((a, b) => b.chance - a.chance)[0];
  if (deckt && deckt.id !== g?.angebot.id) liste.push(`${deckt.firma} allein würde dein Monatsziel schließen (Chance ${prozent(deckt.chance)}).`);
  const a = priorisiert(l.aufgaben, l.heute)[0];
  if (a) liste.push(`Wichtigste Aufgabe: ${a.titel}${a.firma ? ` (${a.firma})` : ''}.`);
  const rest = l.ziele.tagUnternehmen - l.tag.unternehmen;
  if (rest > 0) liste.push(`Noch ${rest} ${rest === 1 ? 'Kontakt' : 'Kontakte'} bis zum Tagesziel.`);
  return liste;
}
