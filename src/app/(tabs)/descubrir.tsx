import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Foto } from '../../components/Foto';
import { Boton, Chip, MensajeError, Sello, Texto, Titulo } from '../../components/ui';
import { descubrir, likesDeHoy, lugares as cargarLugares, miPerfil, swipear } from '../../lib/api';
import { intencionCorta, LIKES_POR_DIA, PREGUNTAS_CORDOBESAS, unirNombres } from '../../lib/datos';
import { colores, fuentes, radios } from '../../lib/theme';
import type { Lugar, Mazo, Perfil, Tarjeta } from '../../lib/tipos';

export default function Descubrir() {
  const [yo, setYo] = useState<Perfil | null>(null);
  const [mazo, setMazo] = useState<Mazo>('citas');
  const [tarjetas, setTarjetas] = useState<Tarjeta[] | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [likes, setLikes] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const tieneAmigos = !!yo?.intenciones.includes('amigos');
  const tieneCitas = !!yo?.intenciones.some((i) => i !== 'amigos');

  const cargar = useCallback(async (m: Mazo) => {
    setTarjetas(null);
    setError(null);
    try {
      const [t, l] = await Promise.all([descubrir(m), likesDeHoy()]);
      setTarjetas(t);
      setLikes(l);
    } catch (e) {
      setError((e as Error).message);
      setTarjetas([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [p, ls] = await Promise.all([miPerfil(), cargarLugares()]);
        setYo(p);
        setLugares(ls);
        const m: Mazo = p && !p.intenciones.some((i) => i !== 'amigos') ? 'amigos' : mazo;
        setMazo(m);
        cargar(m);
      })();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const actual = tarjetas?.[0];
  const nombreLugar = useMemo(() => new Map(lugares.map((l) => [l.id, l.nombre])), [lugares]);

  async function decidir(like: boolean) {
    if (!actual) return;
    setOcupado(true);
    setAviso(null);
    try {
      const match = await swipear(actual.id, mazo, like);
      setTarjetas((t) => (t ? t.slice(1) : t));
      if (like) setLikes((n) => n + 1);
      if (match) router.push(`/match/${match}`);
      else if (like) setAviso(`Le diste like a ${actual.nombre}. Si es mutuo, te avisamos.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  function cambiarMazo(m: Mazo) {
    setMazo(m);
    cargar(m);
  }

  const compartidas = actual?.intenciones.filter((i) => yo?.intenciones.includes(i)) ?? [];

  return (
    <SafeAreaView style={s.pantalla} edges={['top']}>
      <View style={s.encabezado}>
        <Titulo>Descubrir</Titulo>
        <Texto suave style={{ fontSize: 13 }}>{`Likes hoy: ${likes} de ${LIKES_POR_DIA}`}</Texto>
      </View>
      {tieneAmigos && tieneCitas && (
        <View style={s.mazos}>
          <Chip texto="Citas" activo={mazo === 'citas'} onPress={() => cambiarMazo('citas')} />
          <Chip texto="Amigos" activo={mazo === 'amigos'} onPress={() => cambiarMazo('amigos')} />
        </View>
      )}

      {tarjetas === null ? (
        <View style={s.centro}><ActivityIndicator size="large" color={colores.rojo} /></View>
      ) : !actual ? (
        <View style={[s.centro, { padding: 28, gap: 12 }]}>
          <Titulo style={{ textAlign: 'center' }}>Ya viste a todos por hoy</Titulo>
          <Texto suave style={{ textAlign: 'center' }}>
            Solo te mostramos gente que busca lo mismo que vos. Probá sumar otra opción en tu perfil o volvé más tarde.
          </Texto>
          <MensajeError texto={error} />
          <Boton secundario titulo="Actualizar" onPress={() => cargar(mazo)} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            <View style={s.tarjeta}>
              <Foto ruta={actual.fotos[0]} style={s.fotoGrande} etiqueta={`Foto de ${actual.nombre}`} />
              <View style={{ padding: 16, gap: 8 }}>
                <Text style={s.nombre}>{actual.nombre}, {actual.edad}</Text>
                <Sello texto={`En Córdoba · ${actual.barrio}`} />
                <Texto suave>
                  {actual.cercania}
                  {actual.pronombres ? ` · ${actual.pronombres}` : ''}
                  {actual.genero === 'Otra identidad' && actual.genero_texto ? ` · ${actual.genero_texto}` : ''}
                </Texto>
                {actual.laburo ? <Texto>{actual.laburo}</Texto> : null}
                {compartidas.length > 0 && (
                  <Texto fuerte style={{ color: colores.azul }}>
                    Los dos buscan: {unirNombres(compartidas.map((i) => intencionCorta(i, actual.tipo_chongueo)))}
                  </Texto>
                )}
                {actual.lugares_en_comun.length > 0 && (
                  <Texto fuerte>
                    Van a los mismos lugares: {unirNombres(actual.lugares_en_comun.map((id) => nombreLugar.get(id) ?? id))}
                  </Texto>
                )}
              </View>
            </View>

            {actual.prompts.map((pr) => (
              <View key={pr.pregunta} style={s.bloque}>
                <Texto suave style={{ fontSize: 13 }}>{pr.pregunta}</Texto>
                <Text style={s.respuesta}>{pr.respuesta}</Text>
              </View>
            ))}

            {Object.keys(actual.preguntas).length > 0 && (
              <View style={[s.bloque, { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }]}>
                {PREGUNTAS_CORDOBESAS.filter((q) => actual.preguntas[q.id]).map((q) => {
                  const igual = actual.preguntas_en_comun.includes(q.id);
                  return (
                    <View key={q.id} style={[s.tag, igual && { backgroundColor: colores.dorado }]}>
                      <Text style={[s.tagTexto, igual && { color: colores.blanco }]}>{q.resumen(actual.preguntas[q.id])}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {actual.politica && (
              <View style={s.bloque}><Texto suave>Política: {actual.politica}</Texto></View>
            )}

            {actual.fotos.slice(1).map((f) => (
              <Foto key={f} ruta={f} style={s.fotoGrande} etiqueta={`Otra foto de ${actual.nombre}`} />
            ))}
          </ScrollView>
          <View style={s.acciones}>
            {aviso && <Texto suave style={{ fontSize: 13, textAlign: 'center' }}>{aviso}</Texto>}
            <MensajeError texto={error} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Boton secundario titulo="Paso" onPress={() => decidir(false)} deshabilitado={ocupado} style={{ flex: 1 }} />
              <Boton titulo="Me gusta" onPress={() => decidir(true)} deshabilitado={ocupado || likes >= LIKES_POR_DIA} style={{ flex: 1 }} />
            </View>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  encabezado: { paddingHorizontal: 20, paddingTop: 12, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  mazos: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 10 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: radios.grande, overflow: 'hidden', borderWidth: 1, borderColor: colores.borde },
  fotoGrande: { width: '100%', aspectRatio: 4 / 5, borderRadius: radios.grande },
  nombre: { fontFamily: fuentes.titulo, fontSize: 28, color: colores.texto },
  bloque: { backgroundColor: colores.blanco, borderRadius: radios.grande, padding: 16, gap: 4, borderWidth: 1, borderColor: colores.borde },
  respuesta: { fontFamily: fuentes.titulo, fontSize: 20, color: colores.texto },
  tag: { backgroundColor: '#EAF3FB', borderRadius: radios.pill, paddingHorizontal: 12, paddingVertical: 6 },
  tagTexto: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: colores.texto },
  acciones: { padding: 16, gap: 8, borderTopWidth: 1, borderTopColor: colores.borde, backgroundColor: colores.fondo },
});
