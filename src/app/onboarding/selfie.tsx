import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, MensajeError, Pantalla, Sello, Tarjeta, Texto, Titulo } from '../../components/ui';
import { pedirGestoSelfie, verificarSelfie } from '../../lib/api';
import { colores, fuentes } from '../../lib/theme';

const MOTIVOS: Record<string, string> = {
  sin_cara: 'No encontramos una cara en la foto. Ponete de frente a la cámara.',
  varias_caras: 'Salió más de una persona. Sacala solo vos.',
  mala_calidad: 'Salió oscura o movida. Buscá buena luz y quedate quietx un segundo.',
  gesto: 'No vimos el gesto que te pedimos. Te damos otro.',
  no_coincide: 'No coincide con las fotos de tu perfil. Revisá que en tu primera foto se te vea bien la cara.',
  desafio_vencido: 'Pasó mucho tiempo. Te damos un gesto nuevo.',
  demasiados_intentos: 'Llegaste al máximo de intentos. Te damos un gesto nuevo.',
  sin_fotos: 'Primero subí al menos dos fotos de perfil.',
};

type Estado = 'cargando' | 'listo' | 'verificando' | 'verificada' | 'en_revision' | 'rechazada';

export default function Selfie() {
  const [gesto, setGesto] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>('cargando');
  const [motivo, setMotivo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function nuevoGesto() {
    setEstado('cargando');
    try {
      const d = await pedirGestoSelfie();
      setGesto(d.texto);
      setEstado('listo');
    } catch (e) {
      setError((e as Error).message);
      setEstado('listo');
    }
  }

  useEffect(() => { nuevoGesto(); }, []);

  async function sacar() {
    setError(null);
    setMotivo(null);
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) return setError('Necesitamos la cámara para la selfie.');
    const r = await ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, quality: 0.8 });
    if (r.canceled) return;
    setEstado('verificando');
    try {
      const res = await verificarSelfie(r.assets[0].uri);
      setEstado(res.estado);
      setMotivo(res.motivo);
      // Si falló por el gesto o el tiempo, pedimos uno nuevo
      if (res.estado === 'rechazada' && ['gesto', 'desafio_vencido', 'demasiados_intentos'].includes(res.motivo ?? '')) {
        const d = await pedirGestoSelfie();
        setGesto(d.texto);
      }
    } catch (e) {
      setEstado('listo');
      setError((e as Error).message);
    }
  }

  return (
    <Pantalla
      pie={
        estado === 'verificada'
          ? <Boton titulo="Ir a Descubrir" onPress={() => router.replace('/descubrir')} />
          : estado === 'en_revision'
            ? <Boton secundario titulo="Volver más tarde" onPress={() => router.replace('/')} />
            : <Boton
                titulo={estado === 'rechazada' ? 'Probar otra vez' : 'Sacarme la selfie'}
                onPress={sacar}
                cargando={estado === 'verificando' || estado === 'cargando'}
                deshabilitado={!gesto}
              />
      }
    >
      <Texto suave style={s.paso}>Paso 3 de 3</Texto>
      <Titulo>Una selfie y listo</Titulo>
      <Texto suave>
        Así sabemos que sos vos y que es una foto de ahora. La comparamos con tus fotos y se borra apenas terminamos.
      </Texto>

      <Tarjeta style={{ alignItems: 'center', paddingVertical: 28 }}>
        <View style={s.marco} />
        <Texto suave style={{ fontSize: 13 }}>Hacé este gesto en la foto:</Texto>
        <Texto fuerte style={{ fontSize: 18, textAlign: 'center' }}>{gesto ?? '…'}</Texto>
      </Tarjeta>

      {estado === 'verificando' && <Texto suave>Comparando con tus fotos…</Texto>}
      {estado === 'verificada' && <Sello texto="Selfie verificada · sos vos" color={colores.ok} />}
      {estado === 'en_revision' && (
        <Texto>La va a mirar una persona del equipo. Te avisamos apenas esté, suele tardar menos de un día.</Texto>
      )}
      {estado === 'rechazada' && <Texto>{MOTIVOS[motivo ?? ''] ?? 'No pudimos verificarla. Probá otra vez.'}</Texto>}
      <MensajeError texto={error} />
    </Pantalla>
  );
}

const s = StyleSheet.create({
  paso: { fontFamily: fuentes.textoNegro, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
  marco: { width: 160, height: 200, borderRadius: 80, borderWidth: 4, borderColor: colores.celeste, borderStyle: 'dashed', marginBottom: 10 },
});
