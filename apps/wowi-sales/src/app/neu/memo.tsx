import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { Mic, Pause, Play, Square, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { datumKurz } from '@/domain/format';
import { tagVon, uhrzeit } from '@/domain/zeit';
import { behalte, pfad, wirfWeg } from '@/services/ablage';
import { frage, haptik, links, sage } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { Druck, Karte, Leer, Reihe, Rund, T, Trenner, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { useFarben } from '@/ui/thema';

const dauer = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function Aufnahme() {
  const f = useFarben(), rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY), stand = useAudioRecorderState(rec, 250), player = useAudioPlayer(null), spielt = useAudioPlayerStatus(player), [spur, setzeSpur] = useState<string | null>(null);
  const { memos, neuesMemo, loescheMemo } = useStore(), melde = useOberflaeche((s) => s.melde);
  const start = async () => {
    player.pause();
    if (!(await requestRecordingPermissionsAsync()).granted) return frage('Mikrofon ist gesperrt', 'Erlaube den Zugriff in den iPhone-Einstellungen, um Sprachmemos aufzunehmen.', 'Einstellungen öffnen', () => void links.einstellungen());
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }); await rec.prepareToRecordAsync(); rec.record(); haptik.druck();
  };
  const stopp = async () => {
    const sekunden = Math.round(stand.durationMillis / 1000);
    await rec.stop(); await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (!rec.uri) return sage('Nicht gespeichert', 'Die Aufnahme ist leer.');
    neuesMemo({ zeit: new Date().toISOString(), uri: await behalte(rec.uri, 'm4a'), sekunden, titel: 'Sprachmemo' }); haptik.erfolg(); melde('Sprachmemo gespeichert');
  };
  const sicher = (p: Promise<unknown>) => p.catch(() => sage('Aufnahme nicht möglich', 'Bitte versuche es noch einmal.'));
  return <>
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 20 }}>
      <T g="riese" s="stark">{dauer(stand.durationMillis / 1000)}</T>
      <Druck name={stand.isRecording ? 'Aufnahme beenden' : 'Aufnahme starten'} onPress={() => void sicher(stand.isRecording ? stopp() : start())} style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: stand.isRecording ? f.schlecht : f.akzent, alignItems: 'center', justifyContent: 'center' }}>{stand.isRecording ? <Square size={30} color="#1A1000" fill="#1A1000" /> : <Mic size={36} color="#1A1000" />}</Druck>
      <T g="klein" ton="leise">{stand.isRecording ? 'Tippen zum Speichern' : 'Bleibt nur auf diesem iPhone'}</T>
    </View>
    {memos.length > 0 && <Karte style={{ paddingVertical: 4 }}>{memos.map((m, i) => { const an = spur === m.id && spielt.playing; return <View key={m.id}>{i > 0 && <Trenner />}<Zeile Icon={Mic} titel={m.titel} unter={`${datumKurz(tagVon(new Date(m.zeit)))}, ${uhrzeit(new Date(m.zeit))} · ${dauer(m.sekunden)}`} rechts={<Reihe><Rund Icon={an ? Pause : Play} name={an ? 'Anhalten' : 'Abspielen'} onPress={() => { if (an) return player.pause(); if (spur !== m.id) { player.replace(pfad(m.uri)); setzeSpur(m.id); } else void player.seekTo(0); player.play(); }} /><Rund Icon={Trash2} name="Memo löschen" onPress={() => frage('Memo löschen?', 'Die Aufnahme wird endgültig entfernt.', 'Löschen', () => { player.pause(); wirfWeg(m.uri); loescheMemo(m.id); }, true)} /></Reihe>} /></View>; })}</Karte>}
  </>;
}
export default function Sprachmemo() {
  return <Seite blatt titel="Sprachmemo">{Platform.OS === 'web' ? <Leer Icon={Mic} titel="Nur auf dem iPhone" text="Sprachmemos brauchen die App. In dieser Vorschau im Browser ist die Aufnahme abgeschaltet." /> : <Aufnahme />}</Seite>;
}
