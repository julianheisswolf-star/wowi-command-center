import { useRouter } from 'expo-router';
import { ArrowLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Demo, Reihe, Rund, T } from './basis';
import { ABSTAND, useFarben, useMass, useRaender } from './thema';

export function useZurueck() { const r = useRouter(); return () => (r.canGoBack() ? r.back() : r.replace('/')); }

/** Unterseite oder Formular. Formulare öffnen als iOS-Blatt und lassen sich nach unten wegwischen, die Taste unten bleibt mit dem Daumen erreichbar. */
export function Seite({ titel, children, fuss, blatt, rechts }: { titel: string; children: ReactNode; fuss?: ReactNode; blatt?: boolean; rechts?: ReactNode }) {
  const f = useFarben(), r = useRaender(), m = useMass(), zurueck = useZurueck();
  const oben = blatt && Platform.OS === 'ios' ? 14 : r.top + 4;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: blatt && !f.hell ? '#0B0E11' : f.grund }}>
      <View style={{ paddingTop: oben, paddingHorizontal: m.rand, paddingBottom: 8, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <Reihe style={{ gap: ABSTAND.m }}>
          <Rund Icon={blatt ? X : ArrowLeft} name={blatt ? 'Schließen' : 'Zurück'} onPress={zurueck} />
          <View style={{ flex: 1 }}><T s="stark" g="titel" kopf zeilen={1} passend>{titel}</T></View>
          {rechts ?? <Demo />}
        </Reihe>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: m.rand, paddingTop: 8, paddingBottom: fuss ? 20 : r.bottom + 28, gap: ABSTAND.l, width: '100%', maxWidth: 520, alignSelf: 'center' }}>{children}</ScrollView>
      {fuss && <View style={{ paddingHorizontal: m.rand, paddingTop: 10, paddingBottom: r.bottom + 10, width: '100%', maxWidth: 520, alignSelf: 'center' }}>{fuss}</View>}
    </KeyboardAvoidingView>
  );
}
