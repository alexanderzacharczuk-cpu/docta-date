import { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colores, fuentes, radios } from '../lib/theme';

// Franja con la bandera de Córdoba: rojo, blanco con sol dorado, celeste
export function Franja() {
  return (
    <View style={s.franja} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[s.franjaParte, { backgroundColor: colores.rojo }]} />
      <View style={[s.franjaParte, { backgroundColor: colores.blanco, alignItems: 'center' }]}>
        <View style={s.sol} />
      </View>
      <View style={[s.franjaParte, { backgroundColor: colores.celeste }]} />
    </View>
  );
}

export function Pantalla({ children, scroll = true, franja = false, pie }: { children: ReactNode; scroll?: boolean; franja?: boolean; pie?: ReactNode }) {
  return (
    <SafeAreaView style={s.pantalla} edges={['top', 'bottom']}>
      {franja && <Franja />}
      {scroll ? (
        <ScrollView contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={[s.contenido, { flex: 1 }]}>{children}</View>
      )}
      {pie && <View style={s.pie}>{pie}</View>}
    </SafeAreaView>
  );
}

export function Titulo({ children, grande, style }: { children: ReactNode; grande?: boolean; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole="header" style={[s.titulo, grande && { fontSize: 40, lineHeight: 44 }, style]}>{children}</Text>;
}

export function Texto({ children, suave, fuerte, style }: { children: ReactNode; suave?: boolean; fuerte?: boolean; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[s.texto, suave && { color: colores.textoSuave }, fuerte && { fontFamily: fuentes.textoFuerte }, style]}>
      {children}
    </Text>
  );
}

export function Etiqueta({ children }: { children: ReactNode }) {
  return <Text style={s.etiqueta}>{children}</Text>;
}

export function Boton({
  titulo, onPress, deshabilitado, cargando, secundario, style,
}: { titulo: string; onPress: () => void; deshabilitado?: boolean; cargando?: boolean; secundario?: boolean; style?: StyleProp<ViewStyle> }) {
  const off = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        secundario ? s.boton2 : s.boton,
        off && !secundario && { backgroundColor: colores.deshabilitado },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={secundario ? colores.texto : colores.blanco} />
      ) : (
        <Text style={[secundario ? s.boton2Texto : s.botonTexto, off && !secundario && { color: colores.textoSuave }]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

export function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: activo }}
      onPress={onPress}
      style={[s.chip, activo ? { backgroundColor: colores.azul, borderColor: colores.azul } : null]}
    >
      <Text style={[s.chipTexto, activo && { color: colores.blanco }]}>{texto}</Text>
    </Pressable>
  );
}

export function Chips({ opciones, elegidas, onCambiar, max }: { opciones: string[]; elegidas: string[]; onCambiar: (v: string[]) => void; max?: number }) {
  return (
    <View style={s.chips}>
      {opciones.map((o) => {
        const activo = elegidas.includes(o);
        return (
          <Chip
            key={o}
            texto={o}
            activo={activo}
            onPress={() => {
              if (activo) onCambiar(elegidas.filter((e) => e !== o));
              else if (!max || elegidas.length < max) onCambiar([...elegidas, o]);
            }}
          />
        );
      })}
    </View>
  );
}

export function Unica({ opciones, valor, onCambiar }: { opciones: string[]; valor: string | null | undefined; onCambiar: (v: string | null) => void }) {
  return (
    <View style={s.chips}>
      {opciones.map((o) => (
        <Chip key={o} texto={o} activo={valor === o} onPress={() => onCambiar(valor === o ? null : o)} />
      ))}
    </View>
  );
}

export function Campo({ etiqueta, ayuda, ...props }: TextInputProps & { etiqueta: string; ayuda?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Etiqueta>{etiqueta}</Etiqueta>
      <TextInput accessibilityLabel={etiqueta} placeholderTextColor="#7A8796" style={s.input} {...props} />
      {ayuda ? <Texto suave style={{ fontSize: 13 }}>{ayuda}</Texto> : null}
    </View>
  );
}

export function Interruptor({ valor, onCambiar, etiqueta, detalle }: { valor: boolean; onCambiar: (v: boolean) => void; etiqueta: string; detalle?: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: valor }}
      accessibilityLabel={etiqueta}
      onPress={() => onCambiar(!valor)}
      style={s.interruptorFila}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Texto fuerte>{etiqueta}</Texto>
        {detalle ? <Texto suave style={{ fontSize: 13 }}>{detalle}</Texto> : null}
      </View>
      <View style={[s.tog, { backgroundColor: valor ? colores.azul : '#B9C6D3' }]}>
        <View style={[s.togBola, { left: valor ? 24 : 4 }]} />
      </View>
    </Pressable>
  );
}

export function Tarjeta({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.tarjeta, style]}>{children}</View>;
}

export function Sello({ texto, color = colores.azul }: { texto: string; color?: string }) {
  return (
    <View style={[s.sello, { backgroundColor: color }]}>
      <Text style={s.selloTexto}>{texto}</Text>
    </View>
  );
}

export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return <Text accessibilityLiveRegion="polite" style={s.error}>{texto}</Text>;
}

export function Cargando() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo }}>
      <ActivityIndicator size="large" color={colores.rojo} />
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, gap: 18, flexGrow: 1 },
  pie: { paddingHorizontal: 24, paddingBottom: 12, paddingTop: 8, gap: 8, backgroundColor: colores.fondo },
  franja: { flexDirection: 'row', height: 8 },
  franjaParte: { flex: 1, justifyContent: 'center' },
  sol: { width: 8, height: 8, borderRadius: 4, backgroundColor: colores.dorado },
  titulo: { fontFamily: fuentes.titulo, fontSize: 30, lineHeight: 34, color: colores.texto },
  texto: { fontFamily: fuentes.texto, fontSize: 16, lineHeight: 23, color: colores.texto },
  etiqueta: { fontFamily: fuentes.textoNegro, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase', color: colores.textoSuave },
  boton: { minHeight: 52, borderRadius: radios.pill, backgroundColor: colores.rojo, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  botonTexto: { fontFamily: fuentes.textoNegro, fontSize: 17, color: colores.blanco },
  boton2: { minHeight: 48, borderRadius: radios.pill, borderWidth: 2, borderColor: colores.borde, backgroundColor: colores.blanco, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  boton2Texto: { fontFamily: fuentes.textoFuerte, fontSize: 16, color: colores.texto },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, borderRadius: radios.pill, borderWidth: 2, borderColor: colores.borde, backgroundColor: colores.blanco, paddingHorizontal: 14, justifyContent: 'center' },
  chipTexto: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: colores.texto },
  input: { height: 48, borderWidth: 2, borderColor: colores.borde, borderRadius: radios.chico, paddingHorizontal: 14, fontSize: 16, backgroundColor: colores.blanco, color: colores.texto, fontFamily: fuentes.texto },
  interruptorFila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  tog: { width: 52, height: 32, borderRadius: 16 },
  togBola: { position: 'absolute', top: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: colores.blanco },
  tarjeta: { backgroundColor: colores.blanco, borderRadius: radios.grande, padding: 18, gap: 10, borderWidth: 1, borderColor: colores.borde },
  sello: { alignSelf: 'flex-start', borderRadius: radios.pill, paddingHorizontal: 12, paddingVertical: 5 },
  selloTexto: { fontFamily: fuentes.textoNegro, fontSize: 13, color: colores.blanco },
  error: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: colores.error },
});
