// Contorno APROXIMADO de la provincia de Córdoba (lon, lat).
// Alcanza para el MVP. Antes de lanzar, reemplazalo por el polígono oficial del IGN
// (https://www.ign.gob.ar, capa "Provincias") simplificado a ~200 puntos.
export const PROVINCIA_CORDOBA: [number, number][] = [
  [-64.9, -29.5], [-63.4, -29.45], [-62.3, -29.6], [-62.0, -30.6], [-61.8, -31.8],
  [-61.75, -33.0], [-61.8, -34.3], [-62.9, -34.5], [-63.4, -35.0], [-64.2, -35.0],
  [-64.9, -34.0], [-65.1, -33.0], [-65.4, -32.2], [-65.75, -31.3], [-65.2, -30.2],
];

// Ray casting clásico
export function dentroDeCordoba(lat: number, lng: number): boolean {
  let dentro = false;
  const pts = PROVINCIA_CORDOBA;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const cruza = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (cruza) dentro = !dentro;
  }
  return dentro;
}
