import type { Termin } from '@/domain/typen';
import type { KalenderInfo } from './iphoneKalender';

/** Im Browser gibt es keinen Gerätekalender. */
export const verfuegbar = false;
export const erlaube = async () => false;
export const kalender = async (): Promise<KalenderInfo[]> => [];
export const termine = async (): Promise<Termin[]> => [];
export const schreibe = async (): Promise<void> => { throw new Error('Nur auf dem iPhone verfügbar'); };
