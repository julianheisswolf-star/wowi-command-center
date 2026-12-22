import { StyleSheet, View } from 'react-native';
import { useOberflaeche } from '@/store';
import { Knopf, Reihe, T } from './basis';
import { RADIUS, useFarben } from './thema';

/** Rückfragen im Browser. Auf dem iPhone kommt der native Dialog von iOS. */
export function Dialog() {
  const d = useOberflaeche((s) => s.dialog), zeige = useOberflaeche((s) => s.zeigeDialog), f = useFarben();
  if (!d) return null;
  return (
    <View role="dialog" aria-modal style={[StyleSheet.absoluteFill, { zIndex: 60, backgroundColor: f.schleier, alignItems: 'center', justifyContent: 'center', padding: 28 }]}>
      <View style={{ width: '100%', maxWidth: 340, borderRadius: RADIUS.karte, backgroundColor: f.karte, padding: 20, gap: 10 }}>
        <T g="kopf" s="stark" kopf>{d.titel}</T>{d.text && <T ton="leise">{d.text}</T>}
        <Reihe style={{ marginTop: 8 }}>
          {d.ja && <Knopf klein art="leise" titel="Abbrechen" style={{ flex: 1 }} onPress={() => zeige()} />}
          <Knopf klein art={d.gefaehrlich ? 'gefahr' : 'voll'} titel={d.ja ?? 'OK'} style={{ flex: 1 }} onPress={() => { zeige(); d.dann?.(); }} />
        </Reihe>
      </View>
    </View>
  );
}
