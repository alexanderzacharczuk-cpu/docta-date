const { dentroDeCordoba } = await import('../supabase/functions/_shared/cordoba.ts');
const t: Record<string, [number, number, boolean]> = {
  'Córdoba capital': [-31.42, -64.18, true], 'Río Cuarto': [-33.12, -64.35, true], 'Villa María': [-32.41, -63.24, true],
  'Carlos Paz': [-31.42, -64.50, true], 'Laboulaye': [-34.13, -63.39, true], 'Cruz del Eje': [-30.72, -64.80, true],
  'Villa Dolores': [-31.94, -65.19, true], 'Marcos Juárez': [-32.70, -62.10, true], 'Huinca Renancó': [-34.84, -64.37, true],
  'Mina Clavero': [-31.72, -65.00, true], 'Villa del Totoral': [-30.70, -64.07, true], 'Serrezuela': [-30.64, -65.39, true],
  'Rosario': [-32.95, -60.65, false], 'Rafaela': [-31.25, -61.49, false], 'Merlo (San Luis)': [-32.34, -65.01, false],
  'San Luis': [-33.30, -66.34, false], 'Santiago del Estero': [-27.78, -64.26, false], 'La Rioja': [-29.41, -66.86, false],
  'Mendoza': [-32.89, -68.83, false], 'CABA': [-34.60, -58.38, false], 'Venado Tuerto': [-33.75, -61.97, false],
};
let mal = 0;
for (const [k, [la, lo, esp]] of Object.entries(t)) { const r = dentroDeCordoba(la, lo); if (r !== esp) mal++; console.log((r === esp ? 'OK ' : 'MAL') + ' ' + k + ' → ' + r); }
console.log(mal ? `${mal} fallas` : 'todo bien');
