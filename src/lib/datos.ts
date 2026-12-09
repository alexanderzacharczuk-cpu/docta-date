// Textos y opciones de la app, en cordobés.
import type { Intencion, TipoChongueo } from './tipos';

export function temporada(fecha = new Date()): string {
  const m = fecha.getMonth();
  if (m === 11 || m <= 2) return 'de verano';
  if (m >= 5 && m <= 8) return 'de invierno';
  return 'de temporada';
}

export const INTENCIONES: { id: Intencion; titulo: string; detalle: string }[] = [
  {
    id: 'amigos',
    titulo: 'Amigos de joda y plancitos',
    detalle: 'Gente para salir, ir a una feria o al cine, sin onda romántica. Tiene su propio mazo.',
  },
  {
    id: 'chongueo',
    titulo: 'Chongueo',
    detalle: `Algo sin compromiso. Elegís si es circunstancial o fijo ${temporada()}.`,
  },
  {
    id: 'seria',
    titulo: 'Dios, patria y familia',
    detalle: 'Relación seria, de las de presentar en el asado del domingo.',
  },
];

export function intencionCorta(id: Intencion, tipo?: TipoChongueo | null): string {
  if (id === 'amigos') return 'Joda y plancitos';
  if (id === 'seria') return 'Dios, patria y familia';
  return tipo === 'fijo' ? `Chongueo fijo ${temporada()}` : 'Chongueo circunstancial';
}

// Solo "x" para identidades no binarias
export const GENEROS = ['Mujer', 'Varón', 'Mujer trans', 'Varón trans', 'No binarix', 'Otra identidad'];
export const PRONOMBRES = ['Ella', 'Él', 'Ellx', 'Prefiero no decir'];
export const QUIERO_VER = ['Chicas', 'Chicos', 'Chicxs no binarixs', 'Todo el mundo'];
export const ORIENTACIONES = ['Hetero', 'Gay', 'Lesbiana', 'Bisexual', 'Pansexual', 'Asexual', 'Queer', 'Prefiero no decir'];

export const OPCIONES_FERNET = ['Sí', 'A veces', 'No'];
export const OPCIONES_TABACO = ['No', 'A veces', 'Sí'];
export const OPCIONES_HIJOS = ['Quiero', 'No quiero', 'Tengo', 'No sé todavía'];
export const OPCIONES_MASCOTAS = ['Perro', 'Gato', 'Perro y gato', 'Otra', 'Ninguna'];

export type PreguntaOpciones = { id: string; pregunta: string; opciones: string[]; resumen: (r: string) => string };

export const PREGUNTAS_CORDOBESAS: PreguntaOpciones[] = [
  {
    id: 'fernet',
    pregunta: '¿Cómo te gusta el fernet?',
    opciones: ['Bien cargado', '70/30', 'Con poca coca', 'No tomo fernet'],
    resumen: (r) => (r === 'No tomo fernet' ? r : `Fernet ${r.toLowerCase()}`),
  },
  {
    id: 'mona',
    pregunta: '¿Vas a un baile de La Mona?',
    opciones: ['Sí, de una', 'No'],
    resumen: (r) => (r === 'No' ? 'No va a La Mona' : 'Va al baile de La Mona'),
  },
  {
    id: 'ulises',
    pregunta: '¿Y a uno de Ulises Bueno?',
    opciones: ['Sí, de una', 'No'],
    resumen: (r) => (r === 'No' ? 'No va a Ulises' : 'Va al baile de Ulises'),
  },
  {
    id: 'sierras',
    pregunta: '¿Finde en las sierras?',
    opciones: ['Carlos Paz', 'Calamuchita', 'Traslasierra', 'Me quedo en la ciudad'],
    resumen: (r) => (r === 'Me quedo en la ciudad' ? 'Finde en la ciudad' : `Finde en ${r}`),
  },
  {
    id: 'lomito',
    pregunta: '¿Lomito o sanguche de milanga?',
    opciones: ['Lomito', 'Milanga', 'Los dos'],
    resumen: (r) => (r === 'Los dos' ? 'Lomito y milanga' : `Team ${r.toLowerCase()}`),
  },
  {
    id: 'futbol',
    pregunta: '¿De qué cuadro sos?',
    opciones: ['Talleres', 'Belgrano', 'Instituto', 'Racing', 'Ni ahí con el fútbol'],
    resumen: (r) => (r === 'Ni ahí con el fútbol' ? r : `Hincha de ${r}`),
  },
];

// Política: opcional, apagada por defecto
export const POSTURAS = [
  'Peronista', 'Radical', 'Libertario/a', 'Marxista', 'Marxista-leninista', 'Trotskista',
  'Conservador/a', 'De la ancha avenida del medio',
];

export const PREGUNTAS_POLITICAS: PreguntaOpciones[] = [
  {
    id: 'fernet',
    pregunta: '¿Con quién te tomás un fernet?',
    opciones: ['Milei', 'Cristina', 'Llaryora', 'Schiaretti', 'Con ninguno, tomo solo'],
    resumen: (r) => (r === 'Con ninguno, tomo solo' ? 'Fernet en soledad' : `Fernet con ${r}`),
  },
  {
    id: 'asado',
    pregunta: '¿A quién invitás al asado del domingo?',
    opciones: ['Perón, aunque no venga', 'Alfonsín', 'Del Caño', 'Nadie, el asado es sagrado'],
    resumen: (r) => (r === 'Nadie, el asado es sagrado' ? 'El asado es sagrado' : `Al asado invita a ${r.replace(', aunque no venga', '')}`),
  },
  {
    id: 'mesa',
    pregunta: 'Discusión política en la mesa familiar',
    opciones: ['Me prendo siempre', 'Cambio de tema al toque', 'Me voy al patio'],
    resumen: (r) => r,
  },
  {
    id: 'marcha',
    pregunta: 'La marcha que te sabés entera',
    opciones: ['La marcha peronista', 'La Internacional', 'El himno y gracias', 'Ninguna'],
    resumen: (r) =>
      ({
        'La marcha peronista': 'Se sabe la marcha peronista',
        'La Internacional': 'Se sabe La Internacional',
        'El himno y gracias': 'Con el himno le alcanza',
        Ninguna: 'No se sabe ninguna marcha',
      })[r] ?? r,
  },
];

export const PROMPTS = [
  'Mi fernet ideal es...',
  'El mejor plan en las Sierras',
  'Mi cuarteto de cabecera',
  'Un domingo ideal',
  'Me ganás si...',
];

export const CATEGORIAS = [
  'Bares', 'Cafés y meriendas', 'Ferias y bazares', 'Parques y plazas', 'Cines', 'Cancha', 'Animé', 'Juegos de mesa',
];

export const CUANDO_POR_CATEGORIA: Record<string, string[]> = {
  Bares: ['Jueves · 21:00', 'Viernes · 21:30', 'Sábado · 20:30'],
  'Cafés y meriendas': ['Sábado · 17:30, merienda', 'Domingo · 11:00, café', 'Miércoles · 18:00'],
  'Ferias y bazares': ['Sábado · 18:30', 'Domingo · 18:00', 'Viernes · 19:00'],
  'Parques y plazas': ['Domingo · 18:00, mate', 'Sábado · 17:00', 'Martes · 19:30'],
  Cines: ['Viernes · función de 20:30', 'Sábado · función de 22:00', 'Miércoles · función de 21:00'],
  Cancha: ['Domingo · partido de la fecha', 'Sábado · partido de la fecha', 'Próximo partido de local'],
  Animé: ['Sábado · 17:00', 'Domingo · 17:00', 'Próxima edición'],
  'Juegos de mesa': ['Viernes · 20:00, noche de juegos', 'Miércoles · 19:30', 'Sábado · 18:00'],
};

export const POSES_SELFIE = [
  'Tocate la oreja izquierda con la mano derecha',
  'Guiñá un ojo y sonreí',
  'Mostrá tres dedos al lado de la cara',
  'Mirá para arriba con la boca abierta',
];

export const MAX_LUGARES = 5;
export const MIN_FOTOS = 2;
export const MAX_FOTOS = 6;
export const LIKES_POR_DIA = 50;

export function edadDe(nacimiento: string): number {
  const d = new Date(nacimiento + 'T12:00:00');
  if (isNaN(d.getTime())) return NaN;
  const hoy = new Date();
  let a = hoy.getFullYear() - d.getFullYear();
  if (hoy.getMonth() < d.getMonth() || (hoy.getMonth() === d.getMonth() && hoy.getDate() < d.getDate())) a--;
  return a;
}

export function unirNombres(lista: string[]): string {
  if (lista.length <= 1) return lista.join('');
  return lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1];
}
