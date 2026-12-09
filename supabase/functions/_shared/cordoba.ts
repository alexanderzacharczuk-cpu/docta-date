// Límite de la provincia de Córdoba para el sello "En Córdoba".
// El contorno está en limite-cordoba.json. Para regenerarlo con el límite oficial del IGN:
//   node scripts/actualizar-limite.mjs
import limite from "./limite-cordoba.json" with { type: "json" };

const ANILLO = limite.anillo as [number, number][]; // [lon, lat]

// Tolerancia en el borde: el GPS del celu y el contorno tienen error de algunos cientos de metros.
export const TOLERANCIA_KM = 2;

function dentroDelPoligono(lat: number, lng: number): boolean {
  let dentro = false;
  for (let i = 0, j = ANILLO.length - 1; i < ANILLO.length; j = i++) {
    const [xi, yi] = ANILLO[i];
    const [xj, yj] = ANILLO[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

// Distancia aproximada (km) del punto al borde, proyectando en un plano local
function distanciaAlBordeKm(lat: number, lng: number): number {
  const kmLat = 111.32;
  const kmLng = 111.32 * Math.cos((lat * Math.PI) / 180);
  const px = lng * kmLng, py = lat * kmLat;
  let min = Infinity;
  for (let i = 0, j = ANILLO.length - 1; i < ANILLO.length; j = i++) {
    const ax = ANILLO[j][0] * kmLng, ay = ANILLO[j][1] * kmLat;
    const bx = ANILLO[i][0] * kmLng, by = ANILLO[i][1] * kmLat;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    if (d < min) min = d;
  }
  return min;
}

export function dentroDeCordoba(lat: number, lng: number): boolean {
  return dentroDelPoligono(lat, lng) || distanciaAlBordeKm(lat, lng) <= TOLERANCIA_KM;
}
