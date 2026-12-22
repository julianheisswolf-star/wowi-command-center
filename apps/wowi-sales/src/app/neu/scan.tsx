import { CameraView } from 'expo-camera';
import { FileText, ScanLine, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { datumKurz } from '@/domain/format';
import { tagVon, uhrzeit } from '@/domain/zeit';
import { behalte, pfad, wirfWeg } from '@/services/ablage';
import { frage, haptik, sage } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { Karte, Knopf, Leer, Rund, Trenner, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { RADIUS } from '@/ui/thema';

/** Nutzt den Dokumentenscanner von iOS. Seiten bleiben auf dem Gerät. */
export default function Scan() {
  const { dokumente, neuesDokument, loescheDokument } = useStore(), melde = useOberflaeche((s) => s.melde), [offen, oeffne] = useState<string | null>(null), geht = Platform.OS !== 'web' && CameraView.isDocumentScannerAvailable;
  const scannen = async () => {
    try {
      const r = await CameraView.scanDocumentAsync({ quality: 0.7 }); if (!r?.pages.length) return;
      const zeit = new Date().toISOString();
      for (const [i, s] of r.pages.entries()) neuesDokument({ zeit, uri: await behalte(s, 'jpg'), titel: r.pages.length > 1 ? `Scan, Seite ${i + 1}` : 'Scan', seiten: 1 });
      haptik.erfolg(); melde('Dokument gespeichert');
    } catch { sage('Scan nicht möglich', 'Bitte prüfe, ob die Kamera in den iPhone-Einstellungen erlaubt ist.'); }
  };
  return (
    <Seite blatt titel="Dokumente" fuss={geht ? <Knopf titel="Dokument scannen" Icon={ScanLine} onPress={() => void scannen()} /> : undefined}>
      {!geht ? <Leer Icon={ScanLine} titel="Nur auf dem iPhone" text="Der Scanner braucht die Kamera der App." /> : !dokumente.length && <Leer Icon={FileText} titel="Noch keine Dokumente" text="Scans bleiben nur auf diesem iPhone." />}
      {dokumente.length > 0 && <Karte style={{ paddingVertical: 4 }}>{dokumente.map((d, i) => <View key={d.id}>{i > 0 && <Trenner />}<Zeile Icon={FileText} titel={d.titel} unter={`${datumKurz(tagVon(new Date(d.zeit)))}, ${uhrzeit(new Date(d.zeit))}`} onPress={() => oeffne(offen === d.id ? null : d.id)} rechts={<Rund Icon={Trash2} name="Dokument löschen" onPress={() => frage('Dokument löschen?', 'Der Scan wird endgültig entfernt.', 'Löschen', () => { wirfWeg(d.uri); loescheDokument(d.id); }, true)} />} />{offen === d.id && <Image source={{ uri: pfad(d.uri) }} resizeMode="contain" style={{ width: '100%', aspectRatio: 0.71, borderRadius: RADIUS.klein, marginBottom: 12 }} />}</View>)}</Karte>}
    </Seite>
  );
}
