import { plusTage, tagVon } from '@/domain/zeit';
import { useStore } from '@/store';
import { DienstFehler } from './http';
import * as iphone from './iphoneKalender';
import { token, verbunden } from './microsoft/anmeldung';
import { microsoftGraph } from './microsoft/graph';

const text = (e: unknown) => (e instanceof DienstFehler ? e.message : 'Laden fehlgeschlagen. Bitte erneut versuchen.');
const fenster = () => { const h = tagVon(new Date()); return { von: plusTage(h, -31), bis: plusTage(h, 120) }; };

/** Lädt verbundene Quellen neu. Bei Fehlern bleiben die letzten Termine stehen und der Fehler wird gezeigt. */
export async function abgleichen(): Promise<void> {
  const { einstellungen, setzeExtern } = useStore.getState();
  const { von, bis } = fenster();
  const jobs: Promise<void>[] = [];
  if (einstellungen.iphoneKalender.length && iphone.verfuegbar) jobs.push(
    iphone.termine(einstellungen.iphoneKalender, von, bis).then((termine) => setzeExtern('iphone', { termine, stand: new Date().toISOString(), fehler: undefined }), (e) => setzeExtern('iphone', { fehler: text(e) })),
  );
  if (await verbunden().catch(() => false)) {
    const g = microsoftGraph(token);
    jobs.push((async () => {
      const [t, m, a] = await Promise.allSettled([g.termine(von, bis), g.mails(), g.aufgaben()]);
      const fehler = [t, m, a].find((x) => x.status === 'rejected');
      setzeExtern('outlook', {
        ...(t.status === 'fulfilled' ? { termine: t.value } : {}), ...(m.status === 'fulfilled' ? { mails: m.value } : {}), ...(a.status === 'fulfilled' ? { aufgaben: a.value } : {}),
        ...([t, m, a].some((x) => x.status === 'fulfilled') ? { stand: new Date().toISOString() } : {}), fehler: fehler ? text(fehler.reason) : undefined,
      });
    })());
  }
  await Promise.all(jobs);
}
