import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Foto } from '../../components/Foto';
import {
  Boton, Campo, Cargando, Chip, Chips, Etiqueta, Interruptor, MensajeError, Pantalla, Tarjeta, Texto, Titulo, Unica,
} from '../../components/ui';
import {
  barrios as cargarBarrios, borrarFoto, guardarMisLugares, guardarPerfil, lugares as cargarLugares, miPerfil, misLugares,
  siguientePaso, subirFoto,
} from '../../lib/api';
import {
  CATEGORIAS, edadDe, GENEROS, INTENCIONES, MAX_FOTOS, MAX_LUGARES, MIN_FOTOS, OPCIONES_FERNET, OPCIONES_HIJOS,
  OPCIONES_MASCOTAS, OPCIONES_TABACO, ORIENTACIONES, POSTURAS, PREGUNTAS_CORDOBESAS, PREGUNTAS_POLITICAS, PROMPTS,
  PRONOMBRES, QUIERO_VER, temporada,
} from '../../lib/datos';
import { colores, fuentes, radios } from '../../lib/theme';
import type { Barrio, Intencion, Lugar, Perfil, Prompt } from '../../lib/tipos';

// "14/05/2002" <-> "2002-05-14"
function aISO(txt: string): string | null {
  const m = txt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return isNaN(new Date(iso).getTime()) ? null : iso;
}
function deISO(iso: string | null): string {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export default function EditarPerfil() {
  const { editar } = useLocalSearchParams<{ editar?: string }>();
  const modoEdicion = editar === '1';

  const [p, setP] = useState<Perfil | null>(null);
  const [nacTexto, setNacTexto] = useState('');
  const [nacBloqueado, setNacBloqueado] = useState(false);
  const [listaBarrios, setListaBarrios] = useState<Barrio[]>([]);
  const [listaLugares, setListaLugares] = useState<Lugar[]>([]);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [categoria, setCategoria] = useState(CATEGORIAS[0]);
  const [subiendo, setSubiendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [perfil, bs, ls, mis] = await Promise.all([miPerfil(), cargarBarrios(), cargarLugares(), misLugares()]);
      if (!perfil) return;
      setP(perfil);
      setNacTexto(deISO(perfil.nacimiento));
      setNacBloqueado(!!perfil.nacimiento);
      setListaBarrios(bs);
      setListaLugares(ls);
      setElegidos(mis);
    })();
  }, []);

  const nacISO = aISO(nacTexto);
  const edad = nacISO ? edadDe(nacISO) : NaN;

  const faltan = useMemo(() => {
    if (!p) return [];
    const f: string[] = [];
    if (p.fotos.length < MIN_FOTOS) f.push(`${MIN_FOTOS} fotos`);
    if (!p.nombre?.trim()) f.push('nombre');
    if (!nacISO) f.push('fecha de nacimiento');
    else if (edad < 18) f.push('ser mayor de 18');
    if (!p.genero) f.push('género');
    if (p.intenciones.length === 0) f.push('qué buscás');
    if (p.intenciones.includes('chongueo') && !p.tipo_chongueo) f.push('tipo de chongueo');
    if (p.intenciones.some((i) => i !== 'amigos') && p.quiero_ver.length === 0) f.push('a quién querés ver');
    if (!p.barrio_id) f.push('barrio');
    if (!p.reglas_aceptadas_at) f.push('aceptar las reglas');
    return f;
  }, [p, nacISO, edad]);

  if (!p) return <Cargando />;

  const set = (cambios: Partial<Perfil>) => setP({ ...p, ...cambios });

  async function agregarFoto() {
    if (!p || p.fotos.length >= MAX_FOTOS) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [4, 5] });
    if (r.canceled) return;
    setSubiendo(true);
    try {
      const ruta = await subirFoto(r.assets[0].uri);
      const fotos = [...p.fotos, ruta];
      await guardarPerfil({ fotos });
      set({ fotos });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubiendo(false);
    }
  }

  async function sacarFoto(ruta: string) {
    if (!p) return;
    const fotos = p.fotos.filter((f) => f !== ruta);
    await guardarPerfil({ fotos });
    await borrarFoto(ruta);
    set({ fotos });
  }

  function toggleIntencion(id: Intencion) {
    if (!p) return;
    const ya = p.intenciones.includes(id);
    const intenciones = ya ? p.intenciones.filter((i) => i !== id) : [...p.intenciones, id];
    set({ intenciones, tipo_chongueo: intenciones.includes('chongueo') ? p.tipo_chongueo ?? 'circunstancial' : null });
  }

  function setPrompt(i: number, cambios: Partial<Prompt>) {
    if (!p) return;
    const prompts = [...p.prompts];
    prompts[i] = { ...prompts[i], ...cambios };
    set({ prompts });
  }

  async function guardar() {
    if (!p) return;
    setError(null);
    setGuardando(true);
    try {
      await guardarPerfil({
        nombre: p.nombre?.trim() || null,
        ...(nacBloqueado ? {} : { nacimiento: nacISO }),
        genero: p.genero,
        genero_texto: p.genero === 'Otra identidad' ? p.genero_texto : null,
        pronombres: p.pronombres,
        orientaciones: p.orientaciones,
        quiero_ver: p.quiero_ver,
        edad_min: p.edad_min,
        edad_max: p.edad_max,
        intenciones: p.intenciones,
        tipo_chongueo: p.tipo_chongueo,
        barrio_id: p.barrio_id,
        laburo: p.laburo?.trim() || null,
        altura: p.altura,
        fernet: p.fernet,
        tabaco: p.tabaco,
        hijos: p.hijos,
        mascotas: p.mascotas,
        preguntas: p.preguntas,
        prompts: p.prompts.filter((x) => x.respuesta.trim()),
        politica_activa: p.politica_activa,
        politica: p.politica_activa ? p.politica : null,
        politica_preguntas: p.politica_activa ? p.politica_preguntas : {},
        politica_filtro: p.politica_filtro,
        politica_quiero: p.politica_quiero,
        politica_incluir_ocultos: p.politica_incluir_ocultos,
        reglas_aceptadas_at: p.reglas_aceptadas_at,
      });
      await guardarMisLugares(elegidos);
      if (modoEdicion) router.back();
      else router.replace(siguientePaso(await miPerfil()) as never);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  }

  const romantico = p.intenciones.some((i) => i !== 'amigos');
  const lugaresCat = listaLugares.filter((l) => l.categoria === categoria);

  return (
    <Pantalla
      pie={
        <>
          {faltan.length > 0 && <Texto suave style={{ fontSize: 13 }}>Te falta: {faltan.join(', ')}</Texto>}
          <MensajeError texto={error} />
          <Boton titulo={modoEdicion ? 'Guardar cambios' : 'Seguir'} onPress={guardar} cargando={guardando} deshabilitado={faltan.length > 0} />
        </>
      }
    >
      {!modoEdicion && <Texto suave style={s.paso}>Paso 2 de 3</Texto>}
      <Titulo>{modoEdicion ? 'Tu perfil' : 'Armá tu perfil'}</Titulo>
      <Texto suave>Primero lo obligatorio. Lo opcional lo sumás ahora o después.</Texto>

      {/* Fotos */}
      <Etiqueta>{`Fotos · ${p.fotos.length} de ${MAX_FOTOS} (mínimo ${MIN_FOTOS})`}</Etiqueta>
      <View style={s.fotos}>
        {p.fotos.map((f, i) => (
          <Pressable key={f} onLongPress={() => sacarFoto(f)} accessibilityLabel={`Foto ${i + 1}. Mantené apretado para sacarla.`}>
            <Foto ruta={f} style={s.foto} />
          </Pressable>
        ))}
        {p.fotos.length < MAX_FOTOS && (
          <Pressable onPress={agregarFoto} style={[s.foto, s.fotoVacia]} accessibilityRole="button" accessibilityLabel="Agregar foto">
            <Text style={s.mas}>{subiendo ? '…' : '+'}</Text>
          </Pressable>
        )}
      </View>
      <Texto suave style={{ fontSize: 13 }}>Mantené apretada una foto para sacarla.</Texto>

      {/* Datos básicos */}
      <Campo
        etiqueta="Nombre"
        value={p.nombre ?? ''}
        onChangeText={(t) => set({ nombre: t })}
        maxLength={30}
        ayuda="Como querés que te llamen. No hace falta que sea el del DNI."
      />
      <Campo
        etiqueta="Fecha de nacimiento"
        placeholder="DD/MM/AAAA"
        keyboardType="numbers-and-punctuation"
        value={nacTexto}
        onChangeText={setNacTexto}
        editable={!nacBloqueado}
        ayuda={
          nacISO && edad < 18
            ? 'Docta Date es solo para mayores de 18.'
            : `En tu perfil solo se ve la edad${nacISO ? ` (${edad})` : ''}. No se puede cambiar después.`
        }
      />

      <Etiqueta>Género</Etiqueta>
      <Unica opciones={GENEROS} valor={p.genero} onCambiar={(v) => set({ genero: v })} />
      {p.genero === 'Otra identidad' && (
        <Campo etiqueta="¿Cómo te identificás?" value={p.genero_texto ?? ''} onChangeText={(t) => set({ genero_texto: t })} maxLength={40} />
      )}
      <Etiqueta>Pronombres</Etiqueta>
      <Unica opciones={PRONOMBRES} valor={p.pronombres} onCambiar={(v) => set({ pronombres: v })} />
      <Etiqueta>Orientación (opcional)</Etiqueta>
      <Chips opciones={ORIENTACIONES} elegidas={p.orientaciones} onCambiar={(v) => set({ orientaciones: v })} />

      {/* Qué buscás */}
      <Etiqueta>¿Qué buscás? · una, dos o las tres</Etiqueta>
      <View style={{ gap: 10 }}>
        {INTENCIONES.map((it) => {
          const activo = p.intenciones.includes(it.id);
          return (
            <Pressable
              key={it.id}
              onPress={() => toggleIntencion(it.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: activo }}
              style={[s.intencion, activo && { borderColor: colores.azul, backgroundColor: '#EAF3FB' }]}
            >
              <Texto fuerte style={{ fontSize: 17 }}>{it.titulo}</Texto>
              <Texto suave style={{ fontSize: 14 }}>{it.detalle}</Texto>
              {it.id === 'chongueo' && activo && (
                <View style={[s.fila, { marginTop: 8 }]}>
                  <Chip texto="Circunstancial" activo={p.tipo_chongueo === 'circunstancial'} onPress={() => set({ tipo_chongueo: 'circunstancial' })} />
                  <Chip texto={`Fijo ${temporada()}`} activo={p.tipo_chongueo === 'fijo'} onPress={() => set({ tipo_chongueo: 'fijo' })} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {romantico && (
        <>
          <Etiqueta>Para citas, quiero ver</Etiqueta>
          <Chips opciones={QUIERO_VER} elegidas={p.quiero_ver} onCambiar={(v) => set({ quiero_ver: v })} />
          <Texto suave style={{ fontSize: 13 }}>En el mazo de amigos no filtramos por género.</Texto>
          <Etiqueta>Rango de edad que buscás</Etiqueta>
          <View style={s.fila}>
            <TextInput
              accessibilityLabel="Edad mínima"
              style={s.edad}
              keyboardType="number-pad"
              value={String(p.edad_min)}
              onChangeText={(t) => set({ edad_min: Math.max(18, Number(t.replace(/\D/g, '')) || 18) })}
            />
            <Texto>a</Texto>
            <TextInput
              accessibilityLabel="Edad máxima"
              style={s.edad}
              keyboardType="number-pad"
              value={String(p.edad_max)}
              onChangeText={(t) => set({ edad_max: Math.min(99, Number(t.replace(/\D/g, '')) || 99) })}
            />
            <Texto>años</Texto>
          </View>
        </>
      )}

      {/* Barrio */}
      <Etiqueta>Tu barrio</Etiqueta>
      <Unica
        opciones={listaBarrios.map((b) => b.nombre)}
        valor={listaBarrios.find((b) => b.id === p.barrio_id)?.nombre}
        onCambiar={(v) => set({ barrio_id: listaBarrios.find((b) => b.nombre === v)?.id ?? null })}
      />

      {/* Lugares favoritos */}
      <Etiqueta>{`Tus lugares favoritos · ${elegidos.length} de ${MAX_LUGARES}`}</Etiqueta>
      <Texto suave style={{ fontSize: 14 }}>
        Bares, cafés, ferias, parques, cines, la cancha, animé o juegos de mesa. Te mostramos primero a quienes van a los mismos.
      </Texto>
      <Unica opciones={CATEGORIAS} valor={categoria} onCambiar={(v) => v && setCategoria(v)} />
      <View style={{ gap: 8 }}>
        {lugaresCat.map((l) => {
          const activo = elegidos.includes(l.id);
          const lleno = !activo && elegidos.length >= MAX_LUGARES;
          return (
            <Pressable
              key={l.id}
              disabled={lleno}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: activo, disabled: lleno }}
              onPress={() => setElegidos(activo ? elegidos.filter((e) => e !== l.id) : [...elegidos, l.id])}
              style={[s.lugar, activo && { borderColor: colores.azul, backgroundColor: '#EAF3FB' }, lleno && { opacity: 0.5 }]}
            >
              <View style={{ flex: 1 }}>
                <Texto fuerte>{l.nombre}</Texto>
                <Texto suave style={{ fontSize: 13 }}>
                  {l.direccion} · {listaBarrios.find((b) => b.id === l.barrio_id)?.nombre}
                </Texto>
              </View>
              {l.aliado && <Text style={s.aliado}>Aliado</Text>}
            </Pressable>
          );
        })}
      </View>

      {/* Preguntas cordobesas */}
      <Tarjeta>
        <Texto fuerte style={{ fontSize: 18 }}>Preguntas cordobesas</Texto>
        <Texto suave style={{ fontSize: 14 }}>Las usamos para el match: te mostramos primero a quien piensa parecido.</Texto>
        {PREGUNTAS_CORDOBESAS.map((q) => (
          <View key={q.id} style={{ gap: 8, marginTop: 6 }}>
            <Texto fuerte>{q.pregunta}</Texto>
            <Unica
              opciones={q.opciones}
              valor={p.preguntas[q.id]}
              onCambiar={(v) => {
                const preguntas = { ...p.preguntas };
                if (v) preguntas[q.id] = v;
                else delete preguntas[q.id];
                set({ preguntas });
              }}
            />
          </View>
        ))}
      </Tarjeta>

      {/* Prompts */}
      <Etiqueta>{`Prompts cordobeses · ${p.prompts.length} de 3`}</Etiqueta>
      {p.prompts.map((pr, i) => (
        <Tarjeta key={i}>
          <Unica opciones={PROMPTS} valor={pr.pregunta} onCambiar={(v) => v && setPrompt(i, { pregunta: v })} />
          <TextInput
            accessibilityLabel={pr.pregunta}
            style={s.inputLargo}
            multiline
            maxLength={140}
            value={pr.respuesta}
            onChangeText={(t) => setPrompt(i, { respuesta: t })}
            placeholder="Tu respuesta"
            placeholderTextColor="#7A8796"
          />
          <Boton secundario titulo="Sacar" onPress={() => set({ prompts: p.prompts.filter((_, j) => j !== i) })} />
        </Tarjeta>
      ))}
      {p.prompts.length < 3 && (
        <Boton
          secundario
          titulo="Sumar un prompt"
          onPress={() => set({ prompts: [...p.prompts, { pregunta: PROMPTS.find((x) => !p.prompts.some((y) => y.pregunta === x)) ?? PROMPTS[0], respuesta: '' }] })}
        />
      )}

      {/* Datos opcionales */}
      <Etiqueta>Lo opcional</Etiqueta>
      <Campo etiqueta="Laburo o estudio" value={p.laburo ?? ''} onChangeText={(t) => set({ laburo: t })} maxLength={60} placeholder="Estudio Abogacía en la UNC" />
      <Campo
        etiqueta="Altura (cm)"
        keyboardType="number-pad"
        value={p.altura ? String(p.altura) : ''}
        onChangeText={(t) => set({ altura: Number(t.replace(/\D/g, '')) || null })}
      />
      <Texto fuerte>¿Tomás?</Texto>
      <Unica opciones={OPCIONES_FERNET} valor={p.fernet} onCambiar={(v) => set({ fernet: v })} />
      <Texto fuerte>¿Fumás?</Texto>
      <Unica opciones={OPCIONES_TABACO} valor={p.tabaco} onCambiar={(v) => set({ tabaco: v })} />
      <Texto fuerte>Hijos</Texto>
      <Unica opciones={OPCIONES_HIJOS} valor={p.hijos} onCambiar={(v) => set({ hijos: v })} />
      <Texto fuerte>Mascotas</Texto>
      <Unica opciones={OPCIONES_MASCOTAS} valor={p.mascotas} onCambiar={(v) => set({ mascotas: v })} />

      {/* Política */}
      <Tarjeta>
        <Interruptor
          etiqueta="Mostrar mi postura política"
          detalle="Apagado por defecto. Si lo prendés, aceptás mostrar tu postura en el perfil. Lo podés ocultar o borrar cuando quieras."
          valor={p.politica_activa}
          onCambiar={(v) => set({ politica_activa: v })}
        />
        {p.politica_activa && (
          <>
            <Unica opciones={POSTURAS} valor={p.politica} onCambiar={(v) => set({ politica: v })} />
            {PREGUNTAS_POLITICAS.map((q) => (
              <View key={q.id} style={{ gap: 8, marginTop: 6 }}>
                <Texto fuerte>{q.pregunta}</Texto>
                <Unica
                  opciones={q.opciones}
                  valor={p.politica_preguntas[q.id]}
                  onCambiar={(v) => {
                    const politica_preguntas = { ...p.politica_preguntas };
                    if (v) politica_preguntas[q.id] = v;
                    else delete politica_preguntas[q.id];
                    set({ politica_preguntas });
                  }}
                />
              </View>
            ))}
          </>
        )}
        <Interruptor
          etiqueta="Filtrar por política"
          detalle="Solo para quien quiera. Funciona en citas y en amigos."
          valor={p.politica_filtro}
          onCambiar={(v) => set({ politica_filtro: v })}
        />
        {p.politica_filtro && (
          <>
            <Chips opciones={POSTURAS} elegidas={p.politica_quiero} onCambiar={(v) => set({ politica_quiero: v })} />
            <Interruptor
              etiqueta="Mostrarme también a quien no muestra su postura"
              valor={p.politica_incluir_ocultos}
              onCambiar={(v) => set({ politica_incluir_ocultos: v })}
            />
          </>
        )}
      </Tarjeta>

      {/* Reglas */}
      <Tarjeta>
        <Texto fuerte style={{ fontSize: 18 }}>Las reglas de la casa</Texto>
        <Texto suave>
          Respeto siempre, nada de pedir plata y si algo no te cierra, lo reportás en dos toques. Las primeras citas, en lugares
          públicos.
        </Texto>
        <Interruptor
          etiqueta="Acepto las reglas"
          valor={!!p.reglas_aceptadas_at}
          onCambiar={(v) => set({ reglas_aceptadas_at: v ? new Date().toISOString() : null })}
        />
      </Tarjeta>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  paso: { fontFamily: fuentes.textoNegro, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
  fotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  foto: { width: 100, height: 125, borderRadius: radios.chico },
  fotoVacia: { borderWidth: 2, borderStyle: 'dashed', borderColor: colores.celeste, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.blanco },
  mas: { fontSize: 34, color: colores.azul, fontFamily: fuentes.titulo },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  intencion: { borderWidth: 2, borderColor: colores.borde, borderRadius: radios.grande, padding: 16, backgroundColor: colores.blanco, gap: 4 },
  edad: { width: 64, height: 48, borderWidth: 2, borderColor: colores.borde, borderRadius: radios.chico, textAlign: 'center', fontSize: 16, backgroundColor: colores.blanco, color: colores.texto },
  lugar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: colores.borde, borderRadius: radios.chico, padding: 12, backgroundColor: colores.blanco },
  aliado: { fontFamily: fuentes.textoNegro, fontSize: 12, color: colores.dorado },
  inputLargo: { minHeight: 80, borderWidth: 2, borderColor: colores.borde, borderRadius: radios.chico, padding: 12, fontSize: 16, backgroundColor: colores.blanco, color: colores.texto, textAlignVertical: 'top' },
});
