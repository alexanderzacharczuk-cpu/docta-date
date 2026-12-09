import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// Con la app abierta igual mostramos el aviso arriba
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function crearCanales() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('matches', {
    name: 'Matches y planes',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#C8102E',
  });
  await Notifications.setNotificationChannelAsync('mensajes', {
    name: 'Mensajes',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#1F6FB2',
  });
}

// Pide permiso, obtiene el token de Expo y lo guarda en Supabase.
// Devuelve false si la persona no dio permiso o es un emulador.
export async function activarNotificaciones(): Promise<boolean> {
  if (!Device.isDevice) return false;
  await crearCanales();

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return false;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn('Falta extra.eas.projectId en app.json: corré "npx eas-cli init".');
    return false;
  }
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.rpc('registrar_dispositivo', {
    p_token: token,
    p_plataforma: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  return !error;
}

// Al cerrar sesión el celu deja de recibir avisos de esa cuenta
export async function desactivarNotificaciones() {
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId || !Device.isDevice) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.from('dispositivos').delete().eq('token', token);
  } catch {
    // sin red o sin permiso: no pasa nada
  }
}

// Al tocar una notificación, abrimos el chat correspondiente
export function escucharToques(): () => void {
  const abrir = (r: Notifications.NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) router.push(url as never);
  };
  // La que abrió la app desde cerrada
  const ultima = Notifications.getLastNotificationResponse();
  if (ultima) abrir(ultima);
  const sub = Notifications.addNotificationResponseReceivedListener(abrir);
  return () => sub.remove();
}
