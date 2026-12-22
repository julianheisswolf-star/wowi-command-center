import { abgleichen, type Bestand } from './lib/abgleich';

/** Verbindet den lokalen Bestand mit dem privaten Speicher des claude.ai-Artifacts (data/users/<id>). */
interface Anschluss { lesen(): Bestand; uebernehmen(b: Bestand): void; status(text: string): void }

export function wolke(a: Anschluss): { senden(): void } {
  let sammlung: any = null, server: Bestand | null = null, laeuft = false, nochmal = false, versuche = 0;
  const nurHier = 'Nur auf diesem Gerät gespeichert';

  async function senden() {
    if (!sammlung || !server) return;
    if (laeuft) { nochmal = true; return; }
    laeuft = true;
    try {
      do {
        nochmal = false;
        const { neu, hochladen } = abgleichen(a.lesen(), server);
        for (const k of hochladen) {
          const satz = JSON.parse(JSON.stringify(neu[k]));
          await sammlung.doc(k).set(satz);
          if ((server[k]?.u ?? 0) < satz.u) server[k] = satz;
        }
      } while (nochmal);
      versuche = 0; a.status('Auf Handy und PC abgeglichen');
    } catch {
      a.status('Abgleich fehlgeschlagen, Änderung liegt nur hier');
      if (versuche++ < 5) setTimeout(senden, 5000 * versuche);
    } finally { laeuft = false; }
  }

  (async () => {
    const claude = (window as any).claude;
    if (!claude?.use) return a.status(nurHier);
    a.status('Abgleich wird geladen …');
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = await user?.id();
    if (!db || !id) return a.status(nurHier);
    sammlung = db.collection('data/users/' + id);
    const uhr = setTimeout(() => a.status('Abgleich gerade nicht erreichbar'), 10000);
    sammlung.onSnapshot((snap: any) => {
      if (snap.metadata.fromCache) return;            // unbestätigter Stand darf nichts überschreiben
      clearTimeout(uhr);
      const s: Bestand = {};
      snap.docs.forEach((d: any) => { s[d.id] = { ...d.data() }; });
      server = s;
      a.uebernehmen(abgleichen(a.lesen(), s).neu);
      senden();
    }, () => { clearTimeout(uhr); sammlung = null; a.status(nurHier); });
  })().catch(() => a.status(nurHier));

  return { senden };
}
