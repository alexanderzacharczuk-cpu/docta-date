import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka';
import { Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Cargando } from '../components/ui';
import { escucharToques } from '../lib/notificaciones';
import { supabase } from '../lib/supabase';

export default function Layout() {
  const [listas] = useFonts({ Fredoka_600SemiBold, Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold });

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT') router.replace('/bienvenida');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Tocar una notificación abre el chat
  useEffect(() => (listas ? escucharToques() : undefined), [listas]);

  if (!listas) return <Cargando />;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F4F8FC' } }}>
        <Stack.Screen name="match/[id]" options={{ presentation: 'modal' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
