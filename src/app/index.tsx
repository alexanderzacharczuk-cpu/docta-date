import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Cargando } from '../components/ui';
import { miPerfil, siguientePaso } from '../lib/api';
import { supabase } from '../lib/supabase';

// Decide a dónde va cada persona: bienvenida, verificaciones, perfil o Descubrir
export default function Inicio() {
  const [destino, setDestino] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return setDestino('/bienvenida');
      try {
        setDestino(siguientePaso(await miPerfil()));
      } catch {
        setDestino('/bienvenida');
      }
    })();
  }, []);

  if (!destino) return <Cargando />;
  return <Redirect href={destino as never} />;
}
