import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, MensajeError, Pantalla, Sello, Tarjeta, Texto, Titulo } from '../../components/ui';
import { POSES_SELFIE } from '../../lib/datos';
import { verificarSelfie } from '../../lib/api';
import { colores, fuentes } from '../../lib/theme';

export default function Selfie() {
  const pose = useMemo(() => POSES_SELFIE[Math.floor(Math.random() * POSES_SELFIE.length)], []);
  const [estado, setEstado] = useState<'inicio' | 'verificando' | 'verificada' | 'en_revision' | 'rechazada'>('inicio');
  const [error, setError] = useState<string | null>(null);

  async function sacar() {
    setError(null);
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) return setError('Necesitamos la cámara para la selfie.');
    const r = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.front,
      quality: 0.7,
      allowsEditing: false,
    });
    if (r.canceled) return;
    setEstado('verificando');
    try {
      const res = await verificarSelfie(r.assets[0].uri);
      setEstado(res as typeof estado);
    } catch (e) {
      setEstado('inicio');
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
            : <Boton titulo={estado === 'rechazada' ? 'Probar otra vez' : 'Sacarme la selfie'} onPress={sacar} cargando={estado === 'verificando'} />
      }
    >
      <Texto suave style={s.paso}>Paso 3 de 3</Texto>
      <Titulo>Una selfie y listo</Titulo>
      <Texto suave>Así sabemos que sos vos y que tenés más de 18. La foto se borra apenas validamos.</Texto>

      <Tarjeta style={{ alignItems: 'center', paddingVertical: 28 }}>
        <View style={s.marco} />
        <Texto suave style={{ fontSize: 13 }}>Hacé este gesto:</Texto>
        <Texto fuerte style={{ fontSize: 18, textAlign: 'center' }}>{pose}</Texto>
      </Tarjeta>

      {estado === 'verificando' && <Texto suave>Comparando con tus fotos…</Texto>}
      {estado === 'verificada' && <Sello texto="Selfie verificada · sos vos" color={colores.ok} />}
      {estado === 'en_revision' && (
        <Texto>La estamos revisando a mano. Te avisamos apenas esté, suele tardar menos de un día.</Texto>
      )}
      {estado === 'rechazada' && (
        <Texto>No coincidió con tus fotos o con el gesto. Buscá buena luz y probá otra vez.</Texto>
      )}
      <MensajeError texto={error} />
    </Pantalla>
  );
}

const s = StyleSheet.create({
  paso: { fontFamily: fuentes.textoNegro, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
  marco: { width: 160, height: 200, borderRadius: 80, borderWidth: 4, borderColor: colores.celeste, borderStyle: 'dashed', marginBottom: 10 },
});
