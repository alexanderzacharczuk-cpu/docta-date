-- Datos iniciales: barrios y lugares favoritos (relevados en dic. 2026).
-- Verificá direcciones y horarios antes de lanzar, y marcá como aliados solo los que firmen.

insert into public.barrios (id, nombre, cercanos) values
  ('centro', 'Centro', array['nueva-cordoba','general-paz','alta-cordoba','cofico']),
  ('nueva-cordoba', 'Nueva Córdoba', array['centro']),
  ('cofico', 'Cofico', array['alta-cordoba','centro','cerro']),
  ('alta-cordoba', 'Alta Córdoba', array['cofico','general-paz','centro']),
  ('general-paz', 'General Paz', array['centro','alta-cordoba']),
  ('cerro', 'Cerro de las Rosas', array['cofico'])
on conflict (id) do nothing;

insert into public.lugares (id, nombre, direccion, barrio_id, categoria, aliado) values
  ('antares', 'Antares', 'San Lorenzo 79', 'nueva-cordoba', 'Bares', true),
  ('astor', 'Astor', 'Vélez Sarsfield 365', 'nueva-cordoba', 'Bares', true),
  ('ruedo', 'El Ruedo', 'Obispo Trejo 84', 'centro', 'Bares', true),
  ('windsor', 'Windsor', 'Buenos Aires 214', 'centro', 'Bares', true),
  ('gallen', 'Saint Gallen', '24 de Septiembre 1035', 'general-paz', 'Bares', true),
  ('naranjos', 'El Patio de los Naranjos', 'Pringles 76', 'general-paz', 'Bares', true),
  ('vidon', 'Vidón', 'Fragueiro 2185', 'alta-cordoba', 'Bares', true),
  ('simona', 'Casa Simona', 'Cervantes 624', 'alta-cordoba', 'Bares', true),
  ('peronperon', 'Perón Perón', 'Isabel la Católica 664', 'alta-cordoba', 'Bares', false),
  ('antarescerro', 'Antares Cerro', 'Rafael Núñez 4226', 'cerro', 'Bares', true),
  ('autoctono', 'Autóctono', 'Mercado de las Rosas', 'cerro', 'Bares', true),
  ('pauza', 'Pauza', 'Chacabuco 682', 'nueva-cordoba', 'Cafés y meriendas', false),
  ('santaluz', 'Santa Luz', 'Vélez Sársfield 89', 'centro', 'Cafés y meriendas', false),
  ('dureau', 'Le Dureau', 'Independencia 180', 'centro', 'Cafés y meriendas', false),
  ('kermes', 'Paseo Kermés', '25 de Mayo 1045', 'general-paz', 'Cafés y meriendas', false),
  ('chezgp', 'Chez', 'Casona en General Paz', 'general-paz', 'Cafés y meriendas', false),
  ('chezcerro', 'Chez Cerro', 'Rafael Núñez y José Reynafé', 'cerro', 'Cafés y meriendas', false),
  ('superanfibio', 'Superanfibio', 'José Roque Funes 1789', 'cerro', 'Cafés y meriendas', false),
  ('estost', 'ES Tostadores', 'Rafael Núñez 4401', 'cerro', 'Cafés y meriendas', false),
  ('feriaartes', 'Feria del Paseo de las Artes', 'Güemes, vie a dom desde las 17', 'nueva-cordoba', 'Ferias y bazares', false),
  ('revol', 'Feria de Objetos Antiguos', 'Pasaje Revol, Güemes', 'nueva-cordoba', 'Ferias y bazares', false),
  ('mnorte', 'Mercado Norte', 'Oncativo y Rivadavia', 'centro', 'Ferias y bazares', false),
  ('paseogp', 'Paseo General Paz', 'Sarmiento 1100', 'general-paz', 'Ferias y bazares', false),
  ('sarmiento', 'Parque Sarmiento', 'Av. Poeta Lugones', 'nueva-cordoba', 'Parques y plazas', false),
  ('buenpastor', 'Paseo del Buen Pastor', 'Hipólito Yrigoyen 325', 'nueva-cordoba', 'Parques y plazas', false),
  ('sanmartin', 'Plaza San Martín', 'Frente a la Catedral', 'centro', 'Parques y plazas', false),
  ('parquegp', 'Parque General Paz', 'A dos cuadras del Paseo General Paz', 'general-paz', 'Parques y plazas', false),
  ('rivadavia', 'Plaza Rivadavia', 'Fragueiro, Baigorrí, Sarachaga y Urquiza', 'alta-cordoba', 'Parques y plazas', false),
  ('hoyts', 'Cinemark Hoyts Patio Olmos', 'Vélez Sarsfield 361', 'nueva-cordoba', 'Cines', false),
  ('cineclub', 'Cineclub Hugo del Carril', 'Bv. San Juan 49', 'nueva-cordoba', 'Cines', false),
  ('kempes', 'Estadio Kempes (Talleres)', 'Chateau Carreras', 'cerro', 'Cancha', false),
  ('gigante', 'Gigante de Alberdi (Belgrano)', 'Barrio Alberdi', 'centro', 'Cancha', false),
  ('monumental', 'Monumental de Alta Córdoba (Instituto)', 'Alta Córdoba', 'alta-cordoba', 'Cancha', false),
  ('caf', 'Córdoba Animé Fest (CAF)', 'Festival anual · sede y fecha a confirmar', 'cerro', 'Animé', false),
  ('littletokyo', 'Little Tokyo Café & Anime', 'Caseros 679 · café, pastelería y manga', 'centro', 'Animé', false),
  ('kitty', 'Kitty Tianguis', 'Feria kawaii en Vidón, Achával Rodríguez 152', 'nueva-cordoba', 'Animé', false),
  ('dragones', 'Aquí Hay Dragones', 'Avellaneda 34', 'centro', 'Juegos de mesa', false),
  ('hipa', 'Casa Hipa', 'Paso de los Andes 222 · club de juegos de mesa', 'centro', 'Juegos de mesa', false)
on conflict (id) do nothing;
