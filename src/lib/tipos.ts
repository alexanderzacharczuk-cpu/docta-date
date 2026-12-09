export type Intencion = 'amigos' | 'chongueo' | 'seria';
export type TipoChongueo = 'circunstancial' | 'fijo';
export type Mazo = 'citas' | 'amigos';
export type EstadoSelfie = 'pendiente' | 'en_revision' | 'verificada' | 'rechazada';

export type Prompt = { pregunta: string; respuesta: string };

export type Perfil = {
  id: string;
  nombre: string | null;
  nacimiento: string | null;
  genero: string | null;
  genero_texto: string | null;
  pronombres: string | null;
  orientaciones: string[];
  quiero_ver: string[];
  edad_min: number;
  edad_max: number;
  intenciones: Intencion[];
  tipo_chongueo: TipoChongueo | null;
  barrio_id: string | null;
  laburo: string | null;
  altura: number | null;
  fernet: string | null;
  tabaco: string | null;
  hijos: string | null;
  mascotas: string | null;
  preguntas: Record<string, string>;
  prompts: Prompt[];
  fotos: string[];
  politica_activa: boolean;
  politica: string | null;
  politica_preguntas: Record<string, string>;
  politica_filtro: boolean;
  politica_quiero: string[];
  politica_incluir_ocultos: boolean;
  selfie_estado: EstadoSelfie;
  en_cordoba_hasta: string | null;
  pausado: boolean;
  modo_discreto: boolean;
  reglas_aceptadas_at: string | null;
};

export type Tarjeta = {
  id: string;
  nombre: string;
  edad: number;
  genero: string;
  genero_texto: string | null;
  pronombres: string | null;
  orientaciones: string[];
  barrio: string;
  cercania: string;
  laburo: string | null;
  altura: number | null;
  fernet: string | null;
  mascotas: string | null;
  hijos: string | null;
  intenciones: Intencion[];
  tipo_chongueo: TipoChongueo | null;
  preguntas: Record<string, string>;
  prompts: Prompt[];
  fotos: string[];
  politica: string | null;
  lugares_en_comun: string[];
  preguntas_en_comun: string[];
  puntaje: number;
};

export type MatchResumen = {
  id: string;
  mazo: Mazo;
  otra_id: string;
  nombre: string;
  edad: number;
  barrio: string | null;
  foto: string | null;
  ultimo_mensaje: string | null;
  ultimo_at: string;
  vence_at: string;
  plan_estado: 'propuesto' | 'confirmado' | 'cancelado' | null;
};

export type Lugar = {
  id: string;
  nombre: string;
  direccion: string;
  barrio_id: string;
  categoria: string;
  aliado: boolean;
};

export type Barrio = { id: string; nombre: string; cercanos: string[] };
