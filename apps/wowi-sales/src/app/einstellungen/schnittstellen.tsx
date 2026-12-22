import { CalendarDays, Check, CloudCog, Mail } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { tagVon, uhrzeit } from '@/domain/zeit';
import { relativ } from '@/domain/format';
import { abgleichen } from '@/services/abgleich';
import { frage, haptik, links, sage } from '@/services/geraet';
import { DienstFehler } from '@/services/http';
import { backendUrl } from '@/services/hubspot/hubspot';
import * as iphone from '@/services/iphoneKalender';
import { abmelden, anmelden, anmeldungMoeglich, verbunden } from '@/services/microsoft/anmeldung';
import { useOberflaeche, useStore } from '@/store';
import { useHeute } from '@/store/abgeleitet';
import { Abschnitt, Druck, Eingabe, Karte, Knopf, Reihe, T, Trenner, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

function Stand({ an, text }: { an: boolean; text?: string }) { const f = useFarben(); return <Reihe style={{ gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: an ? f.gut : f.matt }} /><T g="klein" s="fett" ton={an ? 'gut' : 'leise'}>{text ?? (an ? 'Verbunden' : 'Nicht verbunden')}</T></Reihe>; }

export default function Schnittstellen() {
  const f = useFarben(), heute = useHeute(), { einstellungen: e, setze, setzeExtern, iphone: ip, outlook } = useStore(), melde = useOberflaeche((s) => s.melde);
  const [liste, setzeListe] = useState<iphone.KalenderInfo[]>([]), [an, setzeAn] = useState(false), [laedt, setzeLaedt] = useState(false), geht = Platform.OS !== 'web' && iphone.verfuegbar;
  useEffect(() => { verbunden().then(setzeAn, () => undefined); if (geht && e.iphoneKalender.length) iphone.kalender().then(setzeListe, () => undefined); }, [geht, e.iphoneKalender.length]);
  const suche = async () => { if (!(await iphone.erlaube())) return frage('Kalenderzugriff ist gesperrt', 'Erlaube den vollen Zugriff in den iPhone-Einstellungen.', 'Einstellungen öffnen', () => void links.einstellungen()); setzeListe(await iphone.kalender()); };
  const wahl = async (id: string) => { const neu = e.iphoneKalender.includes(id) ? e.iphoneKalender.filter((x) => x !== id) : [...e.iphoneKalender, id]; setze({ iphoneKalender: neu }); if (neu.length) await abgleichen(); else setzeExtern('iphone', null); };
  const microsoft = async () => { setzeLaedt(true); try { if (await anmelden()) { setzeAn(true); await abgleichen(); haptik.erfolg(); melde('Outlook verbunden'); } } catch (x) { sage('Anmeldung nicht möglich', x instanceof DienstFehler ? x.message : 'Bitte prüfe Mandant, Anwendungs-ID und Verbindung.'); } finally { setzeLaedt(false); } };
  const wann = (iso?: string) => (iso ? `Zuletzt ${relativ(tagVon(new Date(iso)), heute).toLowerCase()} um ${uhrzeit(new Date(iso))}` : undefined);
  return (
    <Seite titel="Schnittstellen">
      <Abschnitt titel="Outlook über das iPhone"><Karte style={{ gap: 12 }}>
        <Reihe style={{ justifyContent: 'space-between' }}><Reihe><CalendarDays size={20} color={f.akzentText} /><T s="stark">Kalender</T></Reihe><Stand an={!!ip.stand && e.iphoneKalender.length > 0} /></Reihe>
        <T g="klein" ton="leise">Der schnelle Weg ohne eigene IT-Freigabe der App: Füge dein wowi-Konto in den iPhone-Einstellungen unter Apps, Kalender, Kalenderaccounts als Microsoft Exchange hinzu. Danach wählst du hier den Kalender.</T>
        {liste.map((k, i) => <View key={k.id}>{i > 0 && <Trenner />}<Druck rolle="checkbox" gewaehlt={e.iphoneKalender.includes(k.id)} name={k.titel} onPress={() => void wahl(k.id)} hit={0}><Reihe style={{ minHeight: 48, gap: 12 }}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: k.farbe ?? f.akzent }} /><View style={{ flex: 1 }}><T s="mittel" zeilen={1}>{k.titel}</T><T g="klein" ton="leise">{k.konto}</T></View>{e.iphoneKalender.includes(k.id) && <Check size={20} color={f.akzentText} strokeWidth={2.6} />}</Reihe></Druck></View>)}
        {ip.fehler ? <T g="klein" ton="schlecht">{ip.fehler}</T> : wann(ip.stand) && <T g="klein" ton="leise">{wann(ip.stand)}</T>}
        {geht ? <Knopf klein art={liste.length ? 'leise' : 'voll'} titel={liste.length ? 'Liste neu laden' : 'iPhone-Kalender wählen'} onPress={() => void suche().catch(() => sage('Nicht möglich', 'Die Kalender ließen sich nicht laden.'))} /> : <T g="klein" s="fett">Nur in der App auf dem iPhone verfügbar.</T>}
      </Karte></Abschnitt>
      <Abschnitt titel="Microsoft 365 direkt"><Karte style={{ gap: 12 }}>
        <Reihe style={{ justifyContent: 'space-between' }}><Reihe><Mail size={20} color={f.akzentText} /><T s="stark">Kalender, Mail, To Do</T></Reihe><Stand an={an} /></Reihe>
        <T g="klein" ton="leise">Zeigt zusätzlich Mails und Aufgaben, nur lesend. Deine IT muss die App dafür in Microsoft Entra registrieren und freigeben. Sie nennt dir diese zwei Kennungen:</T>
        {!an && <><Eingabe titel="Mandanten-ID" value={e.graph.mandant} onChangeText={(t) => setze({ graph: { ...e.graph, mandant: t.trim() } })} autoCapitalize="none" autoCorrect={false} /><Eingabe titel="Anwendungs-ID" value={e.graph.clientId} onChangeText={(t) => setze({ graph: { ...e.graph, clientId: t.trim() } })} autoCapitalize="none" autoCorrect={false} /></>}
        {outlook.fehler ? <T g="klein" ton="schlecht">{outlook.fehler}</T> : wann(outlook.stand) && <T g="klein" ton="leise">{wann(outlook.stand)}</T>}
        {an ? <Knopf klein art="gefahr" titel="Verbindung trennen" onPress={() => frage('Outlook trennen?', 'Termine, Mails und Aufgaben aus Outlook verschwinden aus der App.', 'Trennen', () => void abmelden().then(() => { setzeAn(false); setzeExtern('outlook', null); }), true)} />
          : anmeldungMoeglich() ? <Knopf klein titel={laedt ? 'Einen Moment …' : 'Bei Microsoft anmelden'} aus={laedt || !e.graph.mandant || !e.graph.clientId} onPress={() => void microsoft()} /> : <T g="klein" s="fett">Die Anmeldung braucht die eigenständig gebaute App, in Expo Go und im Browser geht sie nicht.</T>}
      </Karte></Abschnitt>
      <Abschnitt titel="HubSpot"><Karte style={{ gap: 12 }}>
        <Reihe style={{ justifyContent: 'space-between' }}><Reihe><CloudCog size={20} color={f.akzentText} /><T s="stark">Deals und Abschlüsse</T></Reihe><Stand an={false} text={backendUrl ? 'Server hinterlegt' : 'Nicht verbunden'} /></Reihe>
        <T g="klein" ton="leise">HubSpot wird führende Quelle, sobald ein kleiner eigener Server bereitsteht. Er hält das Geheimnis, das HubSpot verlangt und das nicht in eine App gehört. Bis dahin erfasst du Abschlüsse hier.</T>
      </Karte></Abschnitt>
    </Seite>
  );
}
