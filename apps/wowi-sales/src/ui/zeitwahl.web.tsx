import type { Tag } from '@/domain/zeit';
import { Reihe, T } from './basis';
import { RADIUS, SCHRIFT, useFarben } from './thema';

export function Zeitwahl({ titel, tag, zeit, onTag, onZeit }: { titel: string; tag?: Tag; zeit?: string; onTag?: (t: Tag) => void; onZeit?: (z: string) => void }) {
  const f = useFarben();
  const stil = { font: `600 15px ${SCHRIFT.mittel}`, color: f.text, background: f.spur, border: 0, borderRadius: 10, height: 38, padding: '0 10px', colorScheme: f.hell ? 'light' : 'dark' } as const;
  return (
    <Reihe style={{ minHeight: 52, justifyContent: 'space-between', backgroundColor: f.erhoben, borderRadius: RADIUS.mittel, paddingHorizontal: 14 }}>
      <T s="mittel" ton="leise">{titel}</T>
      <Reihe>
        {onTag && <input type="date" aria-label={`${titel} Datum`} value={tag} style={stil} onChange={(e) => { if (e.target.value) onTag(e.target.value); }} />}
        {onZeit && <input type="time" step={300} aria-label={`${titel} Uhrzeit`} value={zeit} style={stil} onChange={(e) => { if (e.target.value) onZeit(e.target.value); }} />}
      </Reihe>
    </Reihe>
  );
}
