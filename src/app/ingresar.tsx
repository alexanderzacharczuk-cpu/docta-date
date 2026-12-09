import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Boton, Campo, MensajeError, Pantalla, Texto, Titulo } from '../components/ui';
import { miPerfil, siguientePaso } from '../lib/api';
import { supabase } from '../lib/supabase';

// Ingreso con código por SMS a un número +54 (o por mail, útil para probar)
export default function Ingresar() {
  const [modo, setModo] = useState<'cel' | 'mail'>('cel');
  const [dato, setDato] = useState('');
  const [codigo, setCodigo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const telefono = '+54' + dato.replace(/\D/g, '').replace(/^0/, '');

  async function pedirCodigo() {
    setError(null);
    setCargando(true);
    const { error } = modo === 'cel'
      ? await supabase.auth.signInWithOtp({ phone: telefono })
      : await supabase.auth.signInWithOtp({ email: dato.trim() });
    setCargando(false);
    if (error) return setError(error.message);
    setEnviado(true);
  }

  async function validar() {
    setError(null);
    setCargando(true);
    const { error } = modo === 'cel'
      ? await supabase.auth.verifyOtp({ phone: telefono, token: codigo.trim(), type: 'sms' })
      : await supabase.auth.verifyOtp({ email: dato.trim(), token: codigo.trim(), type: 'email' });
    if (error) {
      setCargando(false);
      return setError('El código no es válido o venció. Pedí otro.');
    }
    const perfil = await miPerfil();
    setCargando(false);
    router.replace(siguientePaso(perfil) as never);
  }

  const datoValido = modo === 'cel' ? dato.replace(/\D/g, '').length >= 10 : /.+@.+\..+/.test(dato);

  return (
    <Pantalla
      pie={
        enviado
          ? <Boton titulo="Entrar" onPress={validar} cargando={cargando} deshabilitado={codigo.trim().length < 6} />
          : <Boton titulo="Mandame el código" onPress={pedirCodigo} cargando={cargando} deshabilitado={!datoValido} />
      }
    >
      <Titulo>{enviado ? 'Poné el código' : modo === 'cel' ? '¿Cuál es tu celu?' : '¿Cuál es tu mail?'}</Titulo>
      <Texto suave>
        {enviado
          ? `Te lo mandamos a ${modo === 'cel' ? telefono : dato}.`
          : modo === 'cel'
            ? 'Solo números argentinos (+54). Es una de las señales para saber que estás en Córdoba.'
            : 'Te mandamos un código de 6 números.'}
      </Texto>
      {!enviado ? (
        <Campo
          etiqueta={modo === 'cel' ? 'Celular (con característica, sin el 15)' : 'Mail'}
          placeholder={modo === 'cel' ? '351 123 4567' : 'vos@mail.com'}
          keyboardType={modo === 'cel' ? 'phone-pad' : 'email-address'}
          autoCapitalize="none"
          value={dato}
          onChangeText={setDato}
        />
      ) : (
        <Campo etiqueta="Código" placeholder="123456" keyboardType="number-pad" value={codigo} onChangeText={setCodigo} maxLength={6} />
      )}
      <MensajeError texto={error} />
      <View style={{ marginTop: 8 }}>
        {enviado ? (
          <Boton secundario titulo="Cambiar el dato" onPress={() => { setEnviado(false); setCodigo(''); }} />
        ) : (
          <Boton
            secundario
            titulo={modo === 'cel' ? 'Entrar con mail' : 'Entrar con celular'}
            onPress={() => { setModo(modo === 'cel' ? 'mail' : 'cel'); setDato(''); setError(null); }}
          />
        )}
      </View>
    </Pantalla>
  );
}
