import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Boton, Pantalla, Texto, Titulo } from '../components/ui';
import { colores, fuentes } from '../lib/theme';

const PUNTOS = [
  'Solo perfiles con el sello "En Córdoba"',
  'Mayores de 18 con selfie verificada',
  'Matcheás por barrio y por tus lugares favoritos',
];

export default function Bienvenida() {
  return (
    <Pantalla
      franja
      pie={
        <>
          <Boton titulo="Empezar" onPress={() => router.push('/ingresar')} />
          <Texto suave style={{ fontSize: 13, textAlign: 'center' }}>
            Te pedimos la ubicación solo para saber si estás en Córdoba. Nunca mostramos dónde vivís.
          </Texto>
        </>
      }
    >
      <View style={s.marca}>
        <View style={s.logo}><Text style={s.logoTexto}>D</Text></View>
        <Text style={s.nombre}>Docta Date</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
        <Titulo grande>Acá son todos de Córdoba, posta.</Titulo>
        <Texto suave style={{ fontSize: 18, lineHeight: 26 }}>
          Citas con gente que está en la provincia de verdad: ubicación verificada, selfie verificada y planes en bares,
          cafés, parques, ferias, cines, la cancha o una noche de juegos.
        </Texto>
        <View style={{ gap: 10, marginTop: 6 }}>
          {PUNTOS.map((p) => (
            <View key={p} style={s.punto}>
              <View style={s.check}><Text style={s.checkTexto}>✓</Text></View>
              <Texto fuerte style={{ fontSize: 15, flex: 1 }}>{p}</Texto>
            </View>
          ))}
        </View>
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  marca: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  logo: { width: 44, height: 44, borderRadius: 14, backgroundColor: colores.rojo, alignItems: 'center', justifyContent: 'center' },
  logoTexto: { fontFamily: fuentes.titulo, color: colores.blanco, fontSize: 24 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 24, color: colores.texto },
  punto: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 22, height: 22, borderRadius: 11, backgroundColor: colores.azul, alignItems: 'center', justifyContent: 'center' },
  checkTexto: { color: colores.blanco, fontSize: 13, fontFamily: fuentes.textoNegro },
});
