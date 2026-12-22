import { Palmtree, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { arbeitstage, LAENDER, type Arbeitszeit, type Land } from '@/domain/arbeitstage';
import { datum } from '@/domain/format';
import { spanne, TAGE_KURZ } from '@/domain/zeit';
import { neueId, useStore } from '@/store';
import { useHeute } from '@/store/abgeleitet';
import { Abschnitt, Chip, Karte, Knopf, Rund, Schalter, T, Trenner, Umbruch, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { Zeitwahl } from '@/ui/zeitwahl';

export default function ArbeitszeitSeite() {
  const a = useStore((s) => s.einstellungen.arbeitszeit), setze = useStore((s) => s.setze), heute = useHeute(), aendere = (x: Partial<Arbeitszeit>) => setze({ arbeitszeit: { ...a, ...x } });
  const [von, setzeVon] = useState(heute), [bis, setzeBis] = useState(heute), [laender, zeige] = useState(false);
  return (
    <Seite titel="Arbeitszeit">
      <Abschnitt titel="Arbeitstage"><Umbruch>{TAGE_KURZ.map((t, i) => { const an = a.tage.includes(i + 1); return <Chip key={t} titel={t} an={an} onPress={() => { const tage = an ? a.tage.filter((x) => x !== i + 1) : [...a.tage, i + 1].sort(); if (tage.length) aendere({ tage }); }} />; })}</Umbruch><T g="klein" ton="leise">{arbeitstage(spanne('monat', heute), a).length} Arbeitstage in diesem Monat, Feiertage und Urlaub abgezogen.</T></Abschnitt>
      <View style={{ gap: 8 }}><Zeitwahl titel="Beginn" zeit={a.von} onZeit={(z) => aendere({ von: z })} /><Zeitwahl titel="Ende" zeit={a.bis} onZeit={(z) => aendere({ bis: z })} /></View>
      <Abschnitt titel="Feiertage"><Karte style={{ paddingVertical: 4 }}><Zeile titel="Bundesland" rechts={LAENDER[a.land]} pfeil onPress={() => zeige(!laender)} />{laender && <View style={{ paddingBottom: 12 }}><Umbruch>{(Object.keys(LAENDER) as Land[]).map((l) => <Chip key={l} titel={LAENDER[l]} an={l === a.land} onPress={() => { aendere({ land: l }); zeige(false); }} />)}</Umbruch></View>}<Trenner /><Zeile titel="24. und 31. Dezember frei" rechts={<Schalter name="24. und 31. Dezember frei" an={a.heiligabendFrei} onWechsel={(heiligabendFrei) => aendere({ heiligabendFrei })} />} /></Karte></Abschnitt>
      <Abschnitt titel="Urlaub">
        {a.urlaub.length > 0 && <Karte style={{ paddingVertical: 4 }}>{a.urlaub.map((u, i) => <View key={u.id}>{i > 0 && <Trenner />}<Zeile Icon={Palmtree} farbe="#3CCB7F" titel={u.von === u.bis ? datum(u.von) : `${datum(u.von)} bis ${datum(u.bis)}`} unter={`${arbeitstage(u, { ...a, urlaub: [] }).length} Arbeitstage`} rechts={<Rund Icon={Trash2} name="Urlaub entfernen" onPress={() => aendere({ urlaub: a.urlaub.filter((x) => x.id !== u.id) })} />} /></View>)}</Karte>}
        <Zeitwahl titel="Von" tag={von} onTag={(t) => { setzeVon(t); if (t > bis) setzeBis(t); }} /><Zeitwahl titel="Bis" tag={bis} onTag={(t) => setzeBis(t < von ? von : t)} />
        <Knopf klein art="leise" titel="Urlaub hinzufügen" onPress={() => aendere({ urlaub: [...a.urlaub, { id: neueId(), von, bis }].sort((x, y) => x.von.localeCompare(y.von)) })} />
      </Abschnitt>
    </Seite>
  );
}
