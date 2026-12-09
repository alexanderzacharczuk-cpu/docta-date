import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Boton, MensajeError, Pantalla, Sello, Tarjeta, Texto, Titulo } from '../../components/ui';
import { miPerfil, ResultadoUbicacion, siguientePaso, verificarUbicacion } from '../../lib/api';
import { colores, fuentes } from '../../lib/theme';

const CHEQUEOS: { clave: keyof ResultadoUbicacion['checks']; titulo: string; detalle: string }[] = [
  { clave: 'gps', titulo: 'GPS del teléfono', detalle: 'Dentro de la provincia' },
  { clave: 'real', titulo: 'Ubicación real', detalle: 'Sin apps de GPS falso' },
  { clave: 'red', titulo: 'Red', detalle: 'IP argentina, sin VPN' },
];

const MOTIVOS: Record<string, string> = {
  fuera: 'Parece que no estás en la provincia de Córdoba. Docta Date es solo para gente que está acá.',
  gps_falso: 'Detectamos una app de ubicación falsa. Apagala y probá de nuevo.',
  ip: 'Tu conexión sale desde fuera de Argentina. Si usás VPN, apagala y probá de nuevo.',
};

export default function Ubicacion() {
  const [resultado, setResultado] = useState<ResultadoUbicacion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verificar() {
    setError(null);
    setCargando(true);
    try {
      setResultado(await verificarUbicacion());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  async function seguir() {
    router.replace(siguientePaso(await miPerfil()) as never);
  }

  const ok = resultado?.aprobado;

  return (
    <Pantalla
      pie={ok
        ? <Boton titulo="Seguir" onPress={seguir} />
        : <Boton titulo={resultado ? 'Probar de nuevo' : 'Verificar mi ubicación'} onPress={verificar} cargando={cargando} />}
    >
      <Texto suave style={s.paso}>Paso 1 de 3</Texto>
      <Titulo>¿Estás en Córdoba?</Titulo>
      <Texto suave>
        Chequeamos varias señales, porque el GPS solo se puede truchar. Guardamos el resultado, no tus coordenadas.
      </Texto>

      <Tarjeta>
        {CHEQUEOS.map((c) => {
          const estado = !resultado ? 'pendiente' : resultado.checks[c.clave] ? 'ok' : 'mal';
          return (
            <View key={c.clave} style={s.fila}>
              <View style={[s.punto, estado === 'ok' && { backgroundColor: colores.ok }, estado === 'mal' && { backgroundColor: colores.error }]}>
                <Text style={s.puntoTexto}>{estado === 'ok' ? '✓' : estado === 'mal' ? '✕' : ''}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Texto fuerte>{c.titulo}</Texto>
                <Texto suave style={{ fontSize: 13 }}>{c.detalle}</Texto>
              </View>
            </View>
          );
        })}
        <View style={s.fila}>
          <View style={[s.punto, { backgroundColor: colores.ok }]}><Text style={s.puntoTexto}>✓</Text></View>
          <View style={{ flex: 1 }}>
            <Texto fuerte>Teléfono +54</Texto>
            <Texto suave style={{ fontSize: 13 }}>Código por SMS al entrar</Texto>
          </View>
        </View>
      </Tarjeta>

      {ok && (
        <View style={{ gap: 8 }}>
          <Sello texto='Sello "En Córdoba"' />
          <Texto>Ya tenés el sello. Lo renovamos solo cada vez que abrís la app desde la provincia. Si pasás más de 14 días afuera, tu perfil se pausa hasta que vuelvas.</Texto>
        </View>
      )}
      {resultado && !ok && (
        <Tarjeta style={{ borderColor: colores.rojo }}>
          <Texto fuerte>Todavía no llegamos a tu zona</Texto>
          <Texto suave>{MOTIVOS[resultado.motivo ?? 'fuera']}</Texto>
        </Tarjeta>
      )}
      <MensajeError texto={error} />
    </Pantalla>
  );
}

const s = StyleSheet.create({
  paso: { fontFamily: fuentes.textoNegro, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  punto: { width: 26, height: 26, borderRadius: 13, backgroundColor: colores.borde, alignItems: 'center', justifyContent: 'center' },
  puntoTexto: { color: colores.blanco, fontFamily: fuentes.textoNegro, fontSize: 14 },
});
