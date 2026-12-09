import * as Location from 'expo-location';
import { supabase } from './supabase';
import type { Barrio, Lugar, MatchResumen, Mazo, Perfil, Tarjeta } from './tipos';

export async function miId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Tenés que iniciar sesión.');
  return id;
}

export async function miPerfil(): Promise<Perfil | null> {
  const id = await miId();
  const { data, error } = await supabase.from('perfiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as Perfil | null;
}

export async function guardarPerfil(cambios: Partial<Perfil>) {
  const id = await miId();
  const { error } = await supabase.from('perfiles').update(cambios).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function barrios(): Promise<Barrio[]> {
  const { data, error } = await supabase.from('barrios').select('*').order('nombre');
  if (error) throw error;
  return data as Barrio[];
}

export async function lugares(): Promise<Lugar[]> {
  const { data, error } = await supabase.from('lugares').select('*').order('nombre');
  if (error) throw error;
  return data as Lugar[];
}

export async function misLugares(): Promise<string[]> {
  const id = await miId();
  const { data, error } = await supabase.from('perfil_lugares').select('lugar_id').eq('perfil_id', id);
  if (error) throw error;
  return (data ?? []).map((r) => r.lugar_id as string);
}

export async function guardarMisLugares(ids: string[]) {
  const id = await miId();
  const { error: e1 } = await supabase.from('perfil_lugares').delete().eq('perfil_id', id);
  if (e1) throw new Error(e1.message);
  if (ids.length) {
    const { error } = await supabase.from('perfil_lugares').insert(ids.map((l) => ({ perfil_id: id, lugar_id: l })));
    if (error) throw new Error(error.message);
  }
}

// ── Verificación de ubicación ─────────────────────────────────
export type ResultadoUbicacion = {
  aprobado: boolean;
  motivo: 'fuera' | 'gps_falso' | 'ip' | null;
  checks: { gps: boolean; real: boolean; red: boolean };
};

export async function verificarUbicacion(): Promise<ResultadoUbicacion> {
  const permiso = await Location.requestForegroundPermissionsAsync();
  if (permiso.status !== 'granted') {
    throw new Error('Sin permiso de ubicación no podemos saber si estás en Córdoba.');
  }
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const { data, error } = await supabase.functions.invoke('verificar-ubicacion', {
    body: { lat: pos.coords.latitude, lng: pos.coords.longitude, gpsFalso: pos.mocked === true },
  });
  if (error) throw new Error('No pudimos verificar tu ubicación. Probá de nuevo.');
  return data as ResultadoUbicacion;
}

// ── Fotos ─────────────────────────────────────────────────────
async function subir(bucket: string, ruta: string, uri: string) {
  const resp = await fetch(uri);
  const buffer = await resp.arrayBuffer();
  const { error } = await supabase.storage.from(bucket).upload(ruta, buffer, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (error) throw new Error(error.message);
}

export async function subirFoto(uri: string): Promise<string> {
  const id = await miId();
  const ruta = `${id}/${Date.now()}.jpg`;
  await subir('fotos', ruta, uri);
  return ruta;
}

export async function borrarFoto(ruta: string) {
  await supabase.storage.from('fotos').remove([ruta]);
}

const cacheUrls = new Map<string, { url: string; vence: number }>();

export async function urlFoto(ruta: string): Promise<string | null> {
  const c = cacheUrls.get(ruta);
  if (c && c.vence > Date.now()) return c.url;
  const { data } = await supabase.storage.from('fotos').createSignedUrl(ruta, 3600);
  if (!data) return null;
  cacheUrls.set(ruta, { url: data.signedUrl, vence: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

export async function pedirGestoSelfie(): Promise<{ gesto: string; texto: string }> {
  const { data, error } = await supabase.functions.invoke('verificar-selfie', { body: { accion: 'desafio' } });
  if (error) throw new Error('No pudimos preparar la selfie. Probá de nuevo.');
  return data as { gesto: string; texto: string };
}

export type ResultadoSelfie = { estado: 'verificada' | 'rechazada' | 'en_revision'; motivo: string | null };

export async function verificarSelfie(uri: string): Promise<ResultadoSelfie> {
  const id = await miId();
  const ruta = `${id}/selfie-${Date.now()}.jpg`;
  await subir('selfies', ruta, uri);
  const { data, error } = await supabase.functions.invoke('verificar-selfie', { body: { accion: 'verificar', ruta } });
  if (error) throw new Error('No pudimos verificar la selfie. Probá de nuevo.');
  return data as ResultadoSelfie;
}

// ── Descubrir, likes y matches ────────────────────────────────
export async function descubrir(mazo: Mazo): Promise<Tarjeta[]> {
  const { data, error } = await supabase.rpc('descubrir', { p_mazo: mazo, p_limite: 20 });
  if (error) throw new Error(error.message);
  return (data ?? []) as Tarjeta[];
}

export async function swipear(destino: string, mazo: Mazo, like: boolean): Promise<string | null> {
  const { data, error } = await supabase.rpc('swipear', { p_destino: destino, p_mazo: mazo, p_like: like });
  if (error) throw new Error(error.message);
  return (data as string | null) ?? null;
}

export async function likesDeHoy(): Promise<number> {
  const { data } = await supabase.rpc('likes_de_hoy');
  return (data as number) ?? 0;
}

export async function misMatches(): Promise<MatchResumen[]> {
  const { data, error } = await supabase.rpc('mis_matches');
  if (error) throw new Error(error.message);
  return (data ?? []) as MatchResumen[];
}

export type PerfilDeMatch = {
  id: string;
  nombre: string;
  edad: number;
  barrio: string | null;
  fotos: string[];
  lugares_en_comun: string[];
};

export async function perfilDeMatch(matchId: string): Promise<PerfilDeMatch | null> {
  const { data, error } = await supabase.rpc('perfil_de_match', { p_match: matchId });
  if (error) throw new Error(error.message);
  return ((data ?? [])[0] as PerfilDeMatch) ?? null;
}

export async function reportar(reportado: string, motivo: string, detalle?: string) {
  const id = await miId();
  const { error } = await supabase.from('reportes').insert({ autor: id, reportado, motivo, detalle });
  if (error) throw new Error(error.message);
}

export async function borrarCuenta() {
  const { error } = await supabase.functions.invoke('borrar-cuenta');
  if (error) throw new Error('No pudimos borrar la cuenta. Escribinos a soporte.');
  await supabase.auth.signOut();
}

// ¿Dónde tiene que ir esta persona según cómo tiene el perfil?
export function siguientePaso(p: Perfil | null): '/onboarding/ubicacion' | '/onboarding/selfie' | '/onboarding/perfil' | '/descubrir' {
  if (!p || !p.en_cordoba_hasta || new Date(p.en_cordoba_hasta) < new Date()) return '/onboarding/ubicacion';
  const completo =
    !!p.nombre && !!p.nacimiento && !!p.genero && p.intenciones.length > 0 && !!p.barrio_id &&
    p.fotos.length >= 2 && !!p.reglas_aceptadas_at;
  if (!completo) return '/onboarding/perfil';
  if (p.selfie_estado !== 'verificada') return '/onboarding/selfie';
  return '/descubrir';
}
