import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, Share, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Foto } from '../../components/Foto';
import { Boton, Chip, MensajeError, Texto } from '../../components/ui';
import { lugares as cargarLugares, miId, perfilDeMatch, PerfilDeMatch, reportar } from '../../lib/api';
import { CUANDO_POR_CATEGORIA } from '../../lib/datos';
import { supabase } from '../../lib/supabase';
import { colores, fuentes, radios } from '../../lib/theme';
import type { Lugar } from '../../lib/tipos';

type Mensaje = { id: number; autor: string; texto: string; creado_at: string };
type Plan = { plan_lugar_id: string | null; plan_cuando: string | null; plan_estado: string | null; plan_propuesto_por: string | null };

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [yo, setYo] = useState<string | null>(null);
  const [otra, setOtra] = useState<PerfilDeMatch | null>(null);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [borrador, setBorrador] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [armandoPlan, setArmandoPlan] = useState(false);
  const [lugarElegido, setLugarElegido] = useState<string | null>(null);
  const [cuandoElegido, setCuandoElegido] = useState<string | null>(null);
  const lista = useRef<FlatList<Mensaje>>(null);

  const cargarPlan = useCallback(async () => {
    const { data } = await supabase
      .from('matches')
      .select('plan_lugar_id, plan_cuando, plan_estado, plan_propuesto_por')
      .eq('id', id)
      .single();
    setPlan(data as Plan);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    miId().then(setYo);
    perfilDeMatch(id).then(setOtra);
    cargarLugares().then(setLugares);
    cargarPlan();
    supabase
      .from('mensajes')
      .select('id, autor, texto, creado_at')
      .eq('match_id', id)
      .order('creado_at')
      .then(({ data }) => setMensajes((data ?? []) as Mensaje[]));

    // Mensajes y planes en tiempo real
    const canal = supabase
      .channel(`match-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `match_id=eq.${id}` }, (p) => {
        const m = p.new as Mensaje;
        setMensajes((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${id}` }, () => cargarPlan())
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [id, cargarPlan]);

  // Lugares sugeridos: primero los que tienen en común, después aliados
  const sugeridos = useMemo(() => {
    const comunes = lugares.filter((l) => otra?.lugares_en_comun.includes(l.id));
    const aliados = lugares.filter((l) => l.aliado && !comunes.includes(l));
    return [...comunes, ...aliados].slice(0, 8);
  }, [lugares, otra]);

  const lugarDelPlan = lugares.find((l) => l.id === plan?.plan_lugar_id);

  async function enviar() {
    const texto = borrador.trim();
    if (!texto || !yo) return;
    setError(null);
    const { data, error } = await supabase
      .from('mensajes')
      .insert({ match_id: id, autor: yo, texto })
      .select('id, autor, texto, creado_at')
      .single();
    if (error) return setError(error.message);
    setBorrador('');
    setMensajes((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data as Mensaje]));
  }

  async function proponer() {
    if (!lugarElegido || !cuandoElegido) return;
    const { error } = await supabase.rpc('proponer_plan', { p_match: id, p_lugar: lugarElegido, p_cuando: cuandoElegido });
    if (error) return setError(error.message);
    setArmandoPlan(false);
    cargarPlan();
  }

  async function aceptar() {
    const { error } = await supabase.rpc('aceptar_plan', { p_match: id });
    if (error) return setError(error.message);
    cargarPlan();
  }

  function opciones() {
    if (!otra) return;
    Alert.alert(otra.nombre, undefined, [
      { text: 'Reportar', onPress: () => reportar(otra.id, 'reporte desde el chat').then(() => Alert.alert('Gracias', 'Lo revisamos y te avisamos.')) },
      {
        text: 'Deshacer match y bloquear',
        style: 'destructive',
        onPress: async () => {
          await supabase.rpc('deshacer_match', { p_match: id, p_bloquear: true });
          router.back();
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  function compartirCita() {
    if (!lugarDelPlan || !otra) return;
    Share.share({
      message: `Voy a tener una cita con ${otra.nombre} en ${lugarDelPlan.nombre} (${lugarDelPlan.direccion}), ${plan?.plan_cuando}. Te aviso cuando vuelva.`,
    });
  }

  return (
    <SafeAreaView style={s.pantalla} edges={['top', 'bottom']}>
      <View style={s.cabeza}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Volver" style={s.icono}>
          <Text style={s.iconoTexto}>‹</Text>
        </Pressable>
        <Foto ruta={otra?.fotos[0]} style={s.avatar} />
        <View style={{ flex: 1 }}>
          <Text style={s.nombre}>{otra?.nombre}</Text>
          <Texto suave style={{ fontSize: 13 }}>En Córdoba · {otra?.barrio}</Texto>
        </View>
        <Pressable onPress={opciones} accessibilityRole="button" accessibilityLabel="Opciones" style={s.icono}>
          <Text style={s.iconoTexto}>⋯</Text>
        </Pressable>
      </View>

      {/* Plan */}
      <View style={s.plan}>
        {plan?.plan_estado === 'confirmado' && lugarDelPlan ? (
          <>
            <Texto fuerte style={{ color: colores.ok }}>Plan confirmado por los dos</Texto>
            <Texto>{lugarDelPlan.nombre} · {plan.plan_cuando}</Texto>
            <Texto suave style={{ fontSize: 13 }}>{lugarDelPlan.direccion}</Texto>
            <Boton secundario titulo="Compartir mi cita con alguien de confianza" onPress={compartirCita} />
          </>
        ) : plan?.plan_estado === 'propuesto' && lugarDelPlan ? (
          <>
            <Texto fuerte>Plan propuesto: {lugarDelPlan.nombre} · {plan.plan_cuando}</Texto>
            {plan.plan_propuesto_por === yo ? (
              <Texto suave>{`Esperando a ${otra?.nombre ?? ''}…`}</Texto>
            ) : (
              <Boton titulo="Aceptar el plan" onPress={aceptar} />
            )}
          </>
        ) : armandoPlan ? (
          <>
            <Texto fuerte>¿Dónde?</Texto>
            <View style={s.chips}>
              {sugeridos.map((l) => (
                <Chip key={l.id} texto={l.nombre} activo={lugarElegido === l.id} onPress={() => { setLugarElegido(l.id); setCuandoElegido(null); }} />
              ))}
            </View>
            {lugarElegido && (
              <>
                <Texto fuerte>¿Cuándo?</Texto>
                <View style={s.chips}>
                  {(CUANDO_POR_CATEGORIA[lugares.find((l) => l.id === lugarElegido)?.categoria ?? 'Bares'] ?? []).map((c) => (
                    <Chip key={c} texto={c} activo={cuandoElegido === c} onPress={() => setCuandoElegido(c)} />
                  ))}
                </View>
              </>
            )}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Boton secundario titulo="Cancelar" onPress={() => setArmandoPlan(false)} style={{ flex: 1 }} />
              <Boton titulo="Proponer" onPress={proponer} deshabilitado={!lugarElegido || !cuandoElegido} style={{ flex: 1 }} />
            </View>
          </>
        ) : (
          <Boton secundario titulo="Proponer un plan" onPress={() => setArmandoPlan(true)} />
        )}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={lista}
          data={mensajes}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
          ListHeaderComponent={
            <Texto suave style={{ fontSize: 12, textAlign: 'center', marginBottom: 8 }}>
              Por seguridad, en los primeros 10 mensajes no se pueden mandar links, teléfonos ni usuarios de otras redes.
            </Texto>
          }
          renderItem={({ item }) => {
            const mio = item.autor === yo;
            return (
              <View style={[s.burbuja, mio ? s.mia : s.suya]}>
                <Text style={[s.burbujaTexto, mio && { color: colores.blanco }]}>{item.texto}</Text>
              </View>
            );
          }}
        />
        <MensajeError texto={error} />
        <View style={s.redactar}>
          <TextInput
            accessibilityLabel="Mensaje"
            style={s.input}
            placeholder="Escribí algo…"
            placeholderTextColor="#7A8796"
            value={borrador}
            onChangeText={setBorrador}
            multiline
            maxLength={1000}
          />
          <Pressable onPress={enviar} style={s.enviar} accessibilityRole="button" accessibilityLabel="Enviar">
            <Text style={s.enviarTexto}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1, borderBottomColor: colores.borde, backgroundColor: colores.blanco },
  icono: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconoTexto: { fontSize: 28, color: colores.texto },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  nombre: { fontFamily: fuentes.textoNegro, fontSize: 17, color: colores.texto },
  plan: { padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: colores.borde, backgroundColor: '#FBF7F0' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  burbuja: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mia: { alignSelf: 'flex-end', backgroundColor: colores.azul },
  suya: { alignSelf: 'flex-start', backgroundColor: colores.blanco, borderWidth: 1, borderColor: colores.borde },
  burbujaTexto: { fontFamily: fuentes.texto, fontSize: 16, color: colores.texto },
  redactar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colores.borde, backgroundColor: colores.blanco },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 2, borderColor: colores.borde, borderRadius: radios.chico, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colores.texto },
  enviar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colores.rojo, alignItems: 'center', justifyContent: 'center' },
  enviarTexto: { color: colores.blanco, fontSize: 20 },
});
