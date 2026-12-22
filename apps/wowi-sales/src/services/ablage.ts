import { Directory, File, Paths } from 'expo-file-system';

/** Legt Aufnahmen und Scans dauerhaft in der App ab. Gespeichert wird nur der Dateiname, weil iOS den App-Ordner bei Updates verschiebt. */
const ordner = () => { const d = new Directory(Paths.document, 'ablage'); if (!d.exists) d.create(); return d; };
export async function behalte(uri: string, endung: string): Promise<string> {
  const name = `${Date.now().toString(36)}.${endung}`;
  await new File(uri).copy(new File(ordner(), name));
  return name;
}
export const pfad = (name: string) => new File(ordner(), name).uri;
export function wirfWeg(name: string) { const f = new File(ordner(), name); if (f.exists) f.delete(); }
