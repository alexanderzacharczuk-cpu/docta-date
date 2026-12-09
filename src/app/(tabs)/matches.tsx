import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Foto } from '../../components/Foto';
import { Texto, Titulo } from '../../components/ui';
import { misMatches } from '../../lib/api';
import { colores, fuentes } from '../../lib/theme';
import type { MatchResumen } from '../../lib/tipos';

function horasRestantes(vence: string): number {
  return Math.max(0, Math.round((new Date(vence).getTime() - Date.now()) / 3600000));
}

export default function Matches() {
  const [lista, setLista] = useState<MatchResumen[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      misMatches().then(setLista).catch(() => setLista([]));
    }, []),
  );

  return (
    <SafeAreaView style={s.pantalla} edges={['top']}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12 }}><Titulo>Matches</Titulo></View>
      {lista === null ? (
        <View style={s.centro}><ActivityIndicator color={colores.rojo} /></View>
      ) : lista.length === 0 ? (
        <View style={[s.centro, { padding: 28, gap: 10 }]}>
          <Titulo style={{ textAlign: 'center' }}>Todavía no tenés matches</Titulo>
          <Texto suave style={{ textAlign: 'center' }}>Dale like a alguien en Descubrir. Si es mutuo, el chat se abre al toque.</Texto>
        </View>
      ) : (
        <FlatList
          data={lista}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item }) => (
            <Pressable style={s.fila} onPress={() => router.push(`/chat/${item.id}`)} accessibilityRole="button">
              <Foto ruta={item.foto} style={s.avatar} etiqueta={`Foto de ${item.nombre}`} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.nombre}>{item.nombre}, {item.edad}{item.mazo === 'amigos' ? ' · amigos' : ''}</Text>
                <Texto suave style={{ fontSize: 14 }} >
                  {item.ultimo_mensaje
                    ? item.ultimo_mensaje
                    : `Match nuevo · quedan ${horasRestantes(item.vence_at)} h para escribirse`}
                </Texto>
                {item.plan_estado === 'confirmado' && <Texto fuerte style={{ fontSize: 13, color: colores.ok }}>Plan confirmado</Texto>}
                {item.plan_estado === 'propuesto' && <Texto fuerte style={{ fontSize: 13, color: colores.azul }}>Hay un plan propuesto</Texto>}
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colores.blanco, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: colores.borde },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  nombre: { fontFamily: fuentes.textoNegro, fontSize: 16, color: colores.texto },
});
