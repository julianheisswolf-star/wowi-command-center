import { Tabs } from 'expo-router/js-tabs';
import { Leiste } from '@/ui/navigation';

export default function TabLayout() {
  return (
    <Tabs tabBar={(p) => <Leiste {...p} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} /><Tabs.Screen name="kalender" options={{ title: 'Kalender' }} />
      <Tabs.Screen name="provision" options={{ title: 'Provision' }} /><Tabs.Screen name="performance" options={{ title: 'Performance' }} />
    </Tabs>
  );
}
