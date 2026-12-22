import { arbeitstage, type Arbeitszeit } from './arbeitstage';
import type { Spanne, Tag } from './zeit';

export interface StatusStufe { ab: number; emoji: string; name: string; text: string; farbe: string }

/** `ab` ist der Anteil am zeitanteiligen Soll: 0.9 = 90 %. */
export const STATUS: StatusStufe[] = [
  { ab: 0, emoji: '💩', name: 'Niete', text: 'Heute ist der Tag, an dem sich das dreht.', farbe: '#A8755A' },
  { ab: 0.4, emoji: '🐌', name: 'Luft nach oben', text: 'Ein guter Abschluss ändert das Bild.', farbe: '#E2574C' },
  { ab: 0.7, emoji: '💪', name: 'Aufholjagd', text: 'Du holst auf. Dranbleiben.', farbe: '#F07B3F' },
  { ab: 0.9, emoji: '🔥', name: 'Im Flow', text: 'Fast auf Kurs, nur noch ein Stück.', farbe: '#F59C00' },
  { ab: 1, emoji: '🚀', name: 'Überflieger', text: 'Du liegst vor deinem Plan.', farbe: '#3CCB7F' },
  { ab: 1.2, emoji: '👑', name: 'Maschine', text: 'Deutlich vor Plan. Stark.', farbe: '#2FB5C4' },
  { ab: 1.5, emoji: '🐐', name: 'Legende', text: 'Das macht dir so schnell keiner nach.', farbe: '#B79CFF' },
];

export interface Zielstand {
  ist: number; ziel: number; fehlt: number;
  /** Ist geteilt durch Ziel */
  erreicht: number;
  /** Zeitanteiliges Soll nach vergangenen Arbeitstagen, ohne den laufenden Tag */
  soll: number;
  /** Ist geteilt durch Soll. null am ersten Arbeitstag, weil es noch kein Soll gibt. */
  tempo: number | null;
  stufe: StatusStufe | null;
  tageGesamt: number; tageVorbei: number; tageRest: number;
  /** Nötiger Umsatz je verbleibendem Arbeitstag, heute eingeschlossen. null, wenn kein Tag mehr bleibt. */
  proTag: number | null;
}

export function stufeFuer(tempo: number | null, erreicht: number, stufen: StatusStufe[] = STATUS): StatusStufe | null {
  const s = [...stufen].sort((a, b) => a.ab - b.ab);
  // Wer sein Ziel voll erreicht hat, ist mindestens Überflieger, egal wie die Tage liegen.
  const wert = erreicht >= 1 ? Math.max(tempo ?? 1, 1) : tempo;
  if (wert === null) return null;
  return s.reduce<StatusStufe | null>((treffer, st) => (wert + 1e-9 >= st.ab ? st : treffer), s[0] ?? null);
}

export function zielstand(ist: number, ziel: number, s: Spanne, heute: Tag, a: Arbeitszeit, stufen?: StatusStufe[]): Zielstand {
  const tage = arbeitstage(s, a);
  const vorbei = tage.filter((t) => t < heute).length;
  const rest = tage.length - vorbei;
  const soll = tage.length ? (ziel * vorbei) / tage.length : 0;
  const erreicht = ziel > 0 ? ist / ziel : 0;
  const tempo = soll > 0 ? ist / soll : null;
  const fehlt = Math.max(0, ziel - ist);
  return { ist, ziel, fehlt, erreicht, soll, tempo, stufe: ziel > 0 ? stufeFuer(tempo, erreicht, stufen) : null, tageGesamt: tage.length, tageVorbei: vorbei, tageRest: rest, proTag: rest > 0 ? fehlt / rest : null };
}
