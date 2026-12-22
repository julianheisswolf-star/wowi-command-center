import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

const merker = new Map<string, string>();

/** Dauerhafter Speicher auf dem Gerät. Fällt er aus (etwa in einer gesperrten Web-Vorschau), bleibt die App mit Arbeitsspeicher benutzbar. */
export const speicher: StateStorage = {
  getItem: async (k) => { try { return await AsyncStorage.getItem(k); } catch { return merker.get(k) ?? null; } },
  setItem: async (k, v) => { merker.set(k, v); try { await AsyncStorage.setItem(k, v); } catch { /* bleibt im Arbeitsspeicher */ } },
  removeItem: async (k) => { merker.delete(k); try { await AsyncStorage.removeItem(k); } catch { /* nichts zu löschen */ } },
};
