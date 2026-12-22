import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import { Alert, Linking, Platform } from 'react-native';
import { useOberflaeche, useStore } from '@/store';

/** Dezentes Tippgefühl, abschaltbar in den Einstellungen. */
export const haptik = {
  leicht: () => { if (useStore.getState().einstellungen.haptik && Platform.OS !== 'web') void Haptics.selectionAsync(); },
  druck: () => { if (useStore.getState().einstellungen.haptik && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); },
  erfolg: () => { if (useStore.getState().einstellungen.haptik && Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); },
};

async function oeffne(...adressen: string[]) {
  for (const a of adressen) { try { await Linking.openURL(a); return; } catch { /* nächste Möglichkeit */ } }
  sage('Lässt sich nicht öffnen', 'Auf diesem Gerät fehlt eine passende App.');
}
export const links = {
  navigation: (ort: string) => oeffne(`https://maps.apple.com/?daddr=${encodeURIComponent(ort)}&dirflg=d`),
  teams: (url: string) => oeffne(url),
  outlook: (link?: string) => (link ? oeffne(link) : oeffne('ms-outlook://', 'https://outlook.office.com/mail/')),
  telefon: (nr: string) => oeffne(`tel:${nr.replace(/[^+\d]/g, '')}`),
  einstellungen: () => (Platform.OS === 'web' ? undefined : Linking.openSettings()),
};

/** Alert gibt es im Browser nicht, dort zeigt die App einen eigenen Dialog (ui/dialog.tsx). */
export function sage(titel: string, text?: string) { if (Platform.OS === 'web') useOberflaeche.getState().zeigeDialog({ titel, text }); else Alert.alert(titel, text); }
export function frage(titel: string, text: string, ja: string, dann: () => void, gefaehrlich = false) {
  if (Platform.OS === 'web') { useOberflaeche.getState().zeigeDialog({ titel, text, ja, dann, gefaehrlich }); return; }
  Alert.alert(titel, text, [{ text: 'Abbrechen', style: 'cancel' }, { text: ja, style: gefaehrlich ? 'destructive' : 'default', onPress: dann }]);
}

export const sperre = {
  moeglich: async () => Platform.OS !== 'web' && (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE,
  /** Face ID, sonst Gerätecode. In Expo Go fragt iOS immer nach dem Code, Face ID kommt mit dem eigenen Build. */
  oeffne: async () => (await LocalAuthentication.authenticateAsync({ promptMessage: 'WOWI SALES entsperren', cancelLabel: 'Abbrechen', fallbackLabel: 'Code eingeben' })).success,
};
