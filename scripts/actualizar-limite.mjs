// Descarga el límite oficial de la provincia de Córdoba del IGN (WFS) y regenera
// supabase/functions/_shared/limite-cordoba.json simplificado a ~400 puntos.
// Uso: node scripts/actualizar-limite.mjs   (necesita acceso a wms.ign.gob.ar)
import { writeFileSync } from 'node:fs';

const URL_IGN =
  'https://wms.ign.gob.ar/geoserver/ign/ows?service=WFS&version=1.0.0&request=GetFeature' +
  '&typeName=ign:provincia&outputFormat=application/json&CQL_FILTER=' + encodeURIComponent("nam='Córdoba'");

const MAX_PUNTOS = 400;

// Douglas-Peucker
function simplificar(puntos, tol) {
  if (puntos.length < 3) return puntos;
  const [a, b] = [puntos[0], puntos.at(-1)];
  let max = 0, idx = 0;
  for (let i = 1; i < puntos.length - 1; i++) {
    const [x, y] = puntos[i];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.abs(dy * x - dx * y + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(dx, dy) || 1);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= tol) return [a, b];
  return [...simplificar(puntos.slice(0, idx + 1), tol).slice(0, -1), ...simplificar(puntos.slice(idx), tol)];
}

const resp = await fetch(URL_IGN);
if (!resp.ok) throw new Error(`El IGN respondió ${resp.status}`);
const geo = await resp.json();
const g = geo.features?.[0]?.geometry;
if (!g) throw new Error('No vino la provincia en la respuesta del IGN');
// Nos quedamos con el anillo exterior más grande
const poligonos = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates];
let anillo = poligonos.map((p) => p[0]).sort((x, y) => y.length - x.length)[0];

let tol = 0.0005;
let simple = simplificar(anillo, tol);
while (simple.length > MAX_PUNTOS) { tol *= 1.5; simple = simplificar(anillo, tol); }

const salida = {
  fuente: `IGN, capa ign:provincia, descargado el ${new Date().toISOString().slice(0, 10)}`,
  provincia: 'Córdoba',
  iso: 'AR-X',
  anillo: simple.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]),
};
writeFileSync(new URL('../supabase/functions/_shared/limite-cordoba.json', import.meta.url), JSON.stringify(salida));
console.log(`Listo: ${salida.anillo.length} puntos (de ${anillo.length}).`);
