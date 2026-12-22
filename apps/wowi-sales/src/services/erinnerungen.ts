import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { uhrzeit } from '@/domain/zeit';
import type { Einstellungen, Termin } from '@/domain/typen';

/** Lokale Mitteilungen, ohne Server. Die Texte erscheinen auf dem Sperrbildschirm und nennen deshalb keine Beträge. */
const an = Platform.OS !== 'web';
if (an) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

export const erlaube = async () => an && (await Notifications.requestPermissionsAsync()).granted;

/** iOS hält höchstens 64 geplante Mitteilungen, deshalb nur die nächsten 40 Termine. */
export async function plane(termine: Termin[], e: Einstellungen): Promise<void> {
  if (!an) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!e.erinnerungen.termine && !e.erinnerungen.tagesstart) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  if (e.erinnerungen.tagesstart) {
    const [hour, minute] = e.arbeitszeit.von.split(':').map(Number) as [number, number];
    for (const t of e.arbeitszeit.tage) await Notifications.scheduleNotificationAsync({ content: { title: 'Guten Morgen', body: 'Dein Tagesbriefing liegt bereit.' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: (t % 7) + 1, hour, minute } });
  }
  if (!e.erinnerungen.termine) return;
  const jetzt = Date.now();
  const naechste = termine.filter((t) => !t.ganztag && !t.erledigt).map((t) => ({ t, wann: Date.parse(t.start) - (e.erinnerungen.vorlaufMin + (t.art === 'aussen' ? (t.fahrzeitMin ?? 0) : 0)) * 60_000 })).filter((x) => x.wann > jetzt).sort((a, b) => a.wann - b.wann).slice(0, 40);
  for (const { t, wann } of naechste) await Notifications.scheduleNotificationAsync({ content: { title: `${uhrzeit(new Date(t.start))} ${t.titel}`, body: [t.firma, t.art === 'aussen' && t.fahrzeitMin ? 'Zeit zum Losfahren' : undefined].filter(Boolean).join(' · ') }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(wann) } });
}
