import { useEffect } from 'react';
import { erreichteZiele } from '@/domain/motivation';
import { haptik } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { useHeute } from '@/store/abgeleitet';

/** Feiert jedes erreichte Monats-, Quartals- und Jahresziel genau einmal. */
export function useZielfeier() {
  const heute = useHeute(), abschluesse = useStore((s) => s.daten.abschluesse), ziele = useStore((s) => s.einstellungen.ziele);
  useEffect(() => {
    const { gefeiert, feiere } = useStore.getState();
    const neu = erreichteZiele(abschluesse, ziele, heute).filter((z) => !gefeiert.includes(z.schluessel));
    if (!neu.length) return;
    neu.forEach((z) => feiere(z.schluessel));
    const o = useOberflaeche.getState();
    haptik.erfolg(); o.feuern(); o.melde(`${neu[0]!.name} erreicht!`);
  }, [abschluesse, ziele, heute]);
}
