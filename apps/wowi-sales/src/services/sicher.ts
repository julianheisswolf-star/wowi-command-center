import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const OPT = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

/** Zugangsdaten liegen nur im iOS-Schlüsselbund, nie im normalen Speicher. Im Browser gibt es keinen, dort wird nichts abgelegt. */
export const sicher = {
  lies: (k: string) => (Platform.OS === 'web' ? Promise.resolve(null) : SecureStore.getItemAsync(k, OPT)),
  schreibe: async (k: string, v: string) => { if (Platform.OS === 'web') throw new Error('Kein sicherer Speicher im Browser'); await SecureStore.setItemAsync(k, v, OPT); },
  loesche: async (k: string) => { if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(k, OPT); },
};
