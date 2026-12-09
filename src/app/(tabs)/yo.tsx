import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Foto } from '../../components/Foto';
import { Boton, Cargando, Interruptor, Pantalla, Sello, Tarjeta, Texto } from '../../components/ui';
import { borrarCuenta, guardarPerfil, miPerfil } from '../../lib/api';
import { edadDe } from '../../lib/datos';
import { desactivarNotificaciones } from '../../lib/notificaciones';
import { supabase } from '../../lib/supabase';
import { colores, fuentes } from '../../lib/theme';
import type { Perfil } from '../../lib/tipos';

export default function Yo() {
  const [p, setP] = useState<Perfil | null>(null);

  useFocusEffect(useCallback(() => { miPerfil().then(setP); }, []));

  if (!p) return <Cargando />;

  const sello = !!p.en_cordoba_hasta && new Date(p.en_cordoba_hasta) > new Date();
  const dias = sello ? Math.ceil((new Date(p.en_cordoba_hasta!).getTime() - Date.now()) / 86400000) : 0;

  async function cambiar(cambios: Partial<Perfil>) {
    setP({ ...p!, ...cambios });
    await guardarPerfil(cambios);
  }

  function confirmarBorrado() {
    Alert.alert(
      '¿Seguro?',
      'Se borran tu perfil, tus fotos, tus matches y tus chats. No hay vuelta atrás.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar todo', style: 'destructive', onPress: () => borrarCuenta() },
      ],
    );
  }

  return (
    <Pantalla>
      <View style={s.cabeza}>
        <Foto ruta={p.fotos[0]} style={s.avatar} etiqueta="Tu foto" />
        <View style={{ flex: 1 }}>
          <Text style={s.nombre}>{p.nombre}, {p.nacimiento ? edadDe(p.nacimiento) : ''}</Text>
          <Texto suave>{p.laburo}</Texto>
        </View>
      </View>

      <Tarjeta>
        {sello ? <Sello texto='Sello "En Córdoba" activo' /> : <Sello texto="Sin sello: verificá tu ubicación" color={colores.rojo} />}
        <Texto suave style={{ fontSize: 14 }}>
          {p.selfie_estado === 'verificada' ? 'Selfie verificada. ' : 'Selfie pendiente. '}
          {sello
            ? `El sello vence en ${dias} días si no abrís la app desde Córdoba. Si pasás más de 14 días fuera de la provincia, tu perfil se pausa hasta que vuelvas.`
            : 'Tu perfil no aparece en Descubrir hasta que verifiques que estás en Córdoba.'}
        </Texto>
        <Boton secundario titulo="Verificar mi ubicación ahora" onPress={() => router.push('/onboarding/ubicacion')} />
      </Tarjeta>

      <Boton titulo="Editar perfil" onPress={() => router.push('/onboarding/perfil?editar=1')} />

      <Tarjeta>
        <Interruptor
          etiqueta="Pausar mi perfil"
          detalle="No aparecés en Descubrir. Tus matches y chats siguen."
          valor={p.pausado}
          onCambiar={(v) => cambiar({ pausado: v })}
        />
        <Interruptor
          etiqueta="Modo discreto"
          detalle="Tu perfil solo lo ven las personas a las que les diste like."
          valor={p.modo_discreto}
          onCambiar={(v) => cambiar({ modo_discreto: v })}
        />
      </Tarjeta>

      <Boton secundario titulo="Cerrar sesión" onPress={async () => { await desactivarNotificaciones(); await supabase.auth.signOut(); }} />
      <Boton secundario titulo="Borrar mi cuenta" onPress={confirmarBorrado} />
    </Pantalla>
  );
}

const s = StyleSheet.create({
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 84, height: 84, borderRadius: 42 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 26, color: colores.texto },
});
