// Gestos que Amazon Rekognition (DetectFaces) puede comprobar en una sola foto.
// Se eligen al azar en el backend para que no se pueda usar una foto vieja.
export type Cara = {
  Pose?: { Yaw?: number; Pitch?: number; Roll?: number };
  Smile?: { Value?: boolean; Confidence?: number };
  MouthOpen?: { Value?: boolean; Confidence?: number };
  EyesOpen?: { Value?: boolean; Confidence?: number };
  Quality?: { Brightness?: number; Sharpness?: number };
  AgeRange?: { Low?: number; High?: number };
};

export const GESTOS: { id: string; texto: string; cumple: (c: Cara) => boolean }[] = [
  {
    id: "sonrisa",
    texto: "Sonreí mostrando los dientes",
    cumple: (c) => !!c.Smile?.Value && (c.Smile.Confidence ?? 0) >= 80,
  },
  {
    id: "boca_abierta",
    texto: "Abrí bien la boca, como diciendo \"¡aaah!\"",
    cumple: (c) => !!c.MouthOpen?.Value && (c.MouthOpen.Confidence ?? 0) >= 80,
  },
  {
    id: "girar_cabeza",
    texto: "Girá un poco la cabeza hacia un costado",
    // En la cámara frontal la imagen viene espejada: aceptamos el giro marcado, sin importar el lado
    cumple: (c) => Math.abs(c.Pose?.Yaw ?? 0) >= 20,
  },
  {
    id: "mirar_arriba",
    texto: "Levantá la pera y mirá un poco para arriba",
    // Aceptamos la cabeza inclinada en cualquier sentido vertical: el signo depende de la cámara
    cumple: (c) => Math.abs(c.Pose?.Pitch ?? 0) >= 12,
  },
];

export function gestoAlAzar() {
  return GESTOS[Math.floor(Math.random() * GESTOS.length)];
}
