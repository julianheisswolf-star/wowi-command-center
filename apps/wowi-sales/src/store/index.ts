import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { demodaten, LEERER_BESTAND, type Datenbestand } from '@/data/demo';
import { erreichteZiele } from '@/domain/motivation';
import { MODELL_AUFTRAG } from '@/domain/provision';
import { STATUS } from '@/domain/status';
import { LEER, type Abschluss, type Angebot, type Aufgabe, type Auszahlung, type Dokument, type Einstellungen, type Gespraech, type Mail, type Memo, type Tageswerte, type Termin } from '@/domain/typen';
import { tagVon, type Tag } from '@/domain/zeit';
import { speicher } from './speicher';

export const STANDARD: Einstellungen = {
  name: 'Julian Heißwolf', vorname: 'Julian', position: 'Key Account Manager', firma: 'WOWI Energy Solutions GmbH',
  ziele: { monat: 100_000, quartal: 250_000, jahr: 1_000_000, tagUnternehmen: 50, tagEntscheider: 10, tagTermine: 3 },
  provision: MODELL_AUFTRAG,
  arbeitszeit: { tage: [1, 2, 3, 4, 5], von: '08:00', bis: '17:00', land: 'BY', urlaub: [], heiligabendFrei: false },
  status: STATUS,
  design: 'dunkel', haptik: true, verborgen: false, sperre: false,
  erinnerungen: { termine: false, vorlaufMin: 15, tagesstart: false },
  graph: { mandant: '', clientId: '' },
  iphoneKalender: [],
};

export interface Extern { termine: Termin[]; mails: Mail[]; aufgaben: Aufgabe[]; stand?: string; fehler?: string }
const KEIN_EXTERN: Extern = { termine: [], mails: [], aufgaben: [] };

export const neueId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

interface Zustand {
  modus: 'demo' | 'eigene'; demoStand?: Tag; geaendert: boolean;
  daten: Datenbestand; memos: Memo[]; dokumente: Dokument[];
  /** Bereits gefeierte Ziele, etwa "monat-2026-12". Verhindert, dass Konfetti mehrfach fällt. */
  gefeiert: string[]; hinweiseGelesen?: string;
  einstellungen: Einstellungen; iphone: Extern; outlook: Extern;
  geladen: boolean;

  ladeDemo(): void; frischeDemo(): void; eigeneDaten(): void;
  setze(e: Partial<Einstellungen>): void;
  zaehle(k: keyof Tageswerte, n: number): void;
  neuerTermin(t: Omit<Termin, 'id' | 'quelle'>): Termin; aendereTermin(id: string, t: Partial<Termin>): void; loescheTermin(id: string): void;
  neueAufgabe(a: Omit<Aufgabe, 'id' | 'quelle'>): void; hakeAb(id: string): void; loescheAufgabe(id: string): void;
  neuesGespraech(g: Omit<Gespraech, 'id' | 'quelle' | 'zeit'>): void;
  neuerAbschluss(a: Omit<Abschluss, 'id' | 'quelle'>, angebotId?: string): void; loescheAbschluss(id: string): void;
  neueAuszahlung(z: Omit<Auszahlung, 'id'>): void; neuesAngebot(a: Omit<Angebot, 'id' | 'quelle'>): void; angebotVerloren(id: string): void; kontaktiert(id: string): void;
  liesMail(id: string): void;
  neuesMemo(m: Omit<Memo, 'id'>): void; loescheMemo(id: string): void; neuesDokument(d: Omit<Dokument, 'id'>): void; loescheDokument(id: string): void;
  feiere(schluessel: string): void; hinweiseGesehen(): void;
  setzeExtern(k: 'iphone' | 'outlook', e: Partial<Extern> | null): void;
}

const heute = () => tagVon(new Date());
/** Frische Demodaten. Ziele, die sie schon erfüllen, gelten als gefeiert, sonst fiele beim ersten Start Konfetti. */
const frisch = (e: Einstellungen) => {
  const daten = demodaten(heute(), e.arbeitszeit, e.provision);
  return { modus: 'demo' as const, demoStand: heute(), geaendert: false, daten, gefeiert: erreichteZiele(daten.abschluesse, e.ziele, heute()).map((z) => z.schluessel) };
};

export const useStore = create<Zustand>()(
  persist(
    (set, get) => {
      const daten = (f: (d: Datenbestand) => Partial<Datenbestand>) => set((s) => ({ daten: { ...s.daten, ...f(s.daten) }, geaendert: true }));
      const quelle = 'lokal' as const;
      const demo = () => frisch(get().einstellungen);
      const erhoehe = (buch: Datenbestand['tagebuch'], w: Partial<Tageswerte>) => {
        const t = heute(), alt = buch[t] ?? LEER, neu = { ...alt };
        for (const k of Object.keys(w) as (keyof Tageswerte)[]) neu[k] = Math.max(0, alt[k] + (w[k] ?? 0));
        return { ...buch, [t]: neu };
      };
      return {
        ...frisch(STANDARD), memos: [], dokumente: [], geladen: false,
        einstellungen: STANDARD, iphone: KEIN_EXTERN, outlook: KEIN_EXTERN,

        ladeDemo: () => set(demo()),
        // Unberührte Demodaten wandern mit dem Kalender, damit "heute" nie leer ist.
        frischeDemo: () => { const s = get(); if (s.modus === 'demo' && !s.geaendert && s.demoStand !== heute()) set(demo()); },
        eigeneDaten: () => set({ modus: 'eigene', demoStand: undefined, geaendert: false, gefeiert: [], daten: LEERER_BESTAND }),
        setze: (e) => set((s) => ({ einstellungen: { ...s.einstellungen, ...e } })),
        zaehle: (k, n) => daten((d) => ({ tagebuch: erhoehe(d.tagebuch, { [k]: n }) })),

        neuerTermin: (t) => { const neu: Termin = { ...t, id: neueId(), quelle }; daten((d) => ({ termine: [...d.termine, neu] })); return neu; },
        aendereTermin: (id, t) => daten((d) => ({
          termine: d.termine.map((x) => (x.id === id ? { ...x, ...t } : x)),
          // Ein erledigter Kundentermin zählt als durchgeführt, das Zurücknehmen zieht ihn wieder ab.
          ...(() => { const x = d.termine.find((y) => y.id === id); return x && (x.art === 'kunde' || x.art === 'aussen') && t.erledigt !== undefined && !!x.erledigt !== t.erledigt ? { tagebuch: erhoehe(d.tagebuch, { durchgefuehrt: t.erledigt ? 1 : -1 }) } : {}; })(),
        })),
        loescheTermin: (id) => daten((d) => ({ termine: d.termine.filter((x) => x.id !== id) })),

        neueAufgabe: (a) => daten((d) => ({ aufgaben: [...d.aufgaben, { ...a, id: neueId(), quelle }] })),
        hakeAb: (id) => daten((d) => ({ aufgaben: d.aufgaben.map((x) => (x.id === id ? { ...x, erledigtAm: x.erledigtAm ? undefined : heute() } : x)) })),
        loescheAufgabe: (id) => daten((d) => ({ aufgaben: d.aufgaben.filter((x) => x.id !== id) })),

        neuesGespraech: (g) => daten((d) => {
          const t = heute();
          // Ein Unternehmen zählt pro Tag nur einmal, auch bei mehreren Anrufen.
          const neueFirma = !d.gespraeche.some((x) => tagVon(new Date(x.zeit)) === t && x.firma.trim().toLowerCase() === g.firma.trim().toLowerCase());
          return {
            gespraeche: [{ ...g, id: neueId(), quelle, zeit: new Date().toISOString() }, ...d.gespraeche],
            tagebuch: erhoehe(d.tagebuch, { anrufe: 1, unternehmen: neueFirma ? 1 : 0, entscheider: ['entscheider', 'termin', 'kein-interesse'].includes(g.ergebnis) ? 1 : 0, vereinbart: g.ergebnis === 'termin' ? 1 : 0 }),
          };
        }),
        neuerAbschluss: (a, angebotId) => daten((d) => ({ abschluesse: [{ ...a, id: neueId(), quelle }, ...d.abschluesse], angebote: d.angebote.filter((o) => o.id !== angebotId) })),
        loescheAbschluss: (id) => daten((d) => ({ abschluesse: d.abschluesse.filter((x) => x.id !== id) })),
        neueAuszahlung: (z) => daten((d) => ({ auszahlungen: [...d.auszahlungen, { ...z, id: neueId() }] })),
        neuesAngebot: (a) => daten((d) => ({ angebote: [...d.angebote, { ...a, id: neueId(), quelle }], tagebuch: erhoehe(d.tagebuch, { angebote: 1 }) })),
        angebotVerloren: (id) => daten((d) => ({ angebote: d.angebote.filter((o) => o.id !== id), tagebuch: erhoehe(d.tagebuch, { verloren: 1 }) })),
        kontaktiert: (id) => daten((d) => ({ angebote: d.angebote.map((o) => (o.id === id ? { ...o, letzterKontakt: heute() } : o)) })),
        liesMail: (id) => daten((d) => ({ mails: d.mails.map((m) => (m.id === id ? { ...m, gelesen: true } : m)) })),

        neuesMemo: (m) => set((s) => ({ memos: [{ ...m, id: neueId() }, ...s.memos] })),
        loescheMemo: (id) => set((s) => ({ memos: s.memos.filter((m) => m.id !== id) })),
        neuesDokument: (d) => set((s) => ({ dokumente: [{ ...d, id: neueId() }, ...s.dokumente] })),
        loescheDokument: (id) => set((s) => ({ dokumente: s.dokumente.filter((m) => m.id !== id) })),
        feiere: (k) => set((s) => (s.gefeiert.includes(k) ? s : { gefeiert: [...s.gefeiert, k] })),
        hinweiseGesehen: () => set({ hinweiseGelesen: new Date().toISOString() }),
        setzeExtern: (k, e) => set((s) => (k === 'iphone' ? { iphone: e ? { ...s.iphone, ...e } : KEIN_EXTERN } : { outlook: e ? { ...s.outlook, ...e } : KEIN_EXTERN })),
      };
    },
    {
      name: 'wowi-sales', version: 1, storage: createJSONStorage(() => speicher),
      // E-Mails aus Outlook werden bewusst nicht auf dem Gerät gespeichert. Termine schon, damit der Kalender offline geht.
      partialize: ({ modus, demoStand, geaendert, daten, memos, dokumente, gefeiert, hinweiseGelesen, einstellungen, iphone, outlook }) => ({ modus, demoStand, geaendert, daten, memos, dokumente, gefeiert, hinweiseGelesen, einstellungen, iphone, outlook: { ...outlook, mails: [] } }),
      // Neue Einstellungen bekommen nach einem Update ihren Standardwert.
      merge: (alt, jetzt) => { const a = (alt ?? {}) as Partial<Zustand>; return { ...jetzt, ...a, einstellungen: { ...jetzt.einstellungen, ...a.einstellungen } }; },
      onRehydrateStorage: () => () => { useStore.setState({ geladen: true }); useStore.getState().frischeDemo(); },
    },
  ),
);

export interface DialogInhalt { titel: string; text?: string; ja?: string; dann?: () => void; gefaehrlich?: boolean }
/** Flüchtige Oberfläche: Schnellaktionen, Konfetti, Meldungen. */
export const useOberflaeche = create<{ dialog?: DialogInhalt; zeigeDialog(d?: DialogInhalt): void; schnell: boolean; konfetti: number; meldung?: { text: string; nr: number }; zeigeSchnell(an: boolean): void; feuern(): void; melde(text: string): void }>()((set) => ({
  schnell: false, konfetti: 0, zeigeDialog: (dialog) => set({ dialog }),
  zeigeSchnell: (schnell) => set({ schnell }), feuern: () => set((s) => ({ konfetti: s.konfetti + 1 })),
  melde: (text) => set((s) => ({ meldung: { text, nr: (s.meldung?.nr ?? 0) + 1 } })),
}));
