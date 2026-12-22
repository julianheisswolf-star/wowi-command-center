/**
 * Abgleich zwischen Handy und PC: ein Datensatz je Aufgabe, Vertrag und Gehaltseinstellung.
 * Je Datensatz gewinnt die jüngste Änderung (u = Zeitstempel in ms). u = 0 heißt „nie angefasst“
 * (Vorgabewerte) und wird nicht hochgeladen. Gelöschtes bleibt als del = true erhalten,
 * damit ein zweites Gerät es nicht wieder anlegt.
 */
export interface Satz { u: number; del?: boolean; [feld: string]: unknown }
export type Bestand = Record<string, Satz>;

export interface Zustand {
  tasks: (Satz & { id: number | string })[];
  pay: Satz & { ver: (Satz & { id: number | string })[] };
}

export function abgleichen(lokal: Bestand, server: Bestand): { neu: Bestand; hochladen: string[] } {
  const neu: Bestand = {}, hochladen: string[] = [];
  for (const k of new Set([...Object.keys(server), ...Object.keys(lokal)])) {
    const l = lokal[k], s = server[k];
    if (l && l.u > (s?.u ?? 0)) { neu[k] = l; hochladen.push(k); }
    else neu[k] = s ?? l;
  }
  return { neu, hochladen };
}

export function zuBestand(z: Zustand): Bestand {
  const b: Bestand = {};
  z.tasks.forEach((t) => { b['task-' + t.id] = t; });
  z.pay.ver.forEach((v) => { b['ver-' + v.id] = v; });
  const { ver: _ver, ...einst } = z.pay;
  b.pay = einst as Satz;
  return b;
}

/** Die Startliste aus v1.0 (IDs 1 bis 7) waren erfundene Beispielkunden und wird überall ausgeblendet. */
const echt = (t: { id: number | string }) => +t.id > 7;

/** Schreibt den Bestand in den Zustand zurück, ohne das pay-Objekt auszutauschen (die Oberfläche hält darauf Referenzen). */
export function ausBestand(z: Zustand, b: Bestand): void {
  const liste = (p: string) => Object.keys(b).filter((k) => k.startsWith(p)).map((k) => ({ ...b[k] }) as Satz & { id: number });
  z.tasks = liste('task-').filter(echt);
  if (b.pay) Object.assign(z.pay, b.pay);
  z.pay.ver = liste('ver-');
}

const VORGABE = { start: '2026-12-01', kist: 8, kvz: 2.18, zkf: 0.5, kind: true };

/** Hebt Daten aus v1.0 (ohne Zeitstempel und Vertrags-IDs) an. Eigene Eingaben bekommen u = 1, Unberührtes u = 0. */
export function migrieren(z: any): Zustand {
  z.tasks = z.tasks.filter(echt);
  z.tasks.forEach((t: any) => { t.u ??= 1; });
  if (!z.pay) z.pay = { ver: [] };
  if (!z.pay.v2) Object.assign(z.pay, { v2: 1, ...VORGABE });
  z.pay.ver.forEach((v: any, i: number) => { v.id ??= `alt${i}-${v.ab}-${v.voc}`; v.u ??= 1; });
  z.pay.u ??= Object.entries(VORGABE).some(([k, w]) => z.pay[k] !== w) ? 1 : 0;
  return z;
}
