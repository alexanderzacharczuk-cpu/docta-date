import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Foto } from '../../components/Foto';
import { Boton, Pantalla, Texto } from '../../components/ui';
import { perfilDeMatch, PerfilDeMatch } from '../../lib/api';
import { colores, fuentes } from '../../lib/theme';

export default function NuevoMatch() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [otra, setOtra] = useState<PerfilDeMatch | null>(null);

  useEffect(() => { if (id) perfilDeMatch(id).then(setOtra); }, [id]);

  return (
    <Pantalla
      franja
      pie={
        <>
          <Boton titulo="Escribirle ahora" onPress={() => router.replace(`/chat/${id}`)} />
          <Boton secundario titulo="Seguir viendo perfiles" onPress={() => router.back()} />
        </>
      }
    >
      <View style={s.centro}>
        <Text style={s.titulo}>¡Es un match!</Text>
        {otra && <Foto ruta={otra.fotos[0]} style={s.foto} etiqueta={`Foto de ${otra.nombre}`} />}
        {otra && <Text style={s.nombre}>{otra.nombre}, {otra.edad}</Text>}
        <Texto suave style={{ textAlign: 'center' }}>
          El chat ya está abierto. Si nadie escribe en 72 horas, el match se cierra.
        </Texto>
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  titulo: { fontFamily: fuentes.titulo, fontSize: 44, color: colores.rojo, textAlign: 'center' },
  foto: { width: 180, height: 180, borderRadius: 90, borderWidth: 6, borderColor: colores.celeste },
  nombre: { fontFamily: fuentes.titulo, fontSize: 26, color: colores.texto },
});
