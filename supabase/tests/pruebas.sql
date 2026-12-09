-- Pruebas de la lógica de la base: matching, likes, chat seguro, verificaciones, modo discreto.
-- Correr con: npm run test:db (necesita Postgres local en el puerto 5499, ver README)
\set ON_ERROR_STOP 1
grant usage on schema public, auth, storage to authenticated;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;
grant execute on all functions in schema public, auth to authenticated;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b');
-- perfiles completos
update perfiles set nombre='Agus', nacimiento='2002-05-14', genero='Varón', quiero_ver='{Chicas}', intenciones='{amigos,chongueo}', tipo_chongueo='fijo', barrio_id='nueva-cordoba', fotos='{a/1.jpg,a/2.jpg}', reglas_aceptadas_at=now(), preguntas='{"fernet":"Bien cargado","mona":"Sí, de una"}', selfie_estado='verificada', en_cordoba_hasta=now()+interval '14 days' where id='00000000-0000-0000-0000-00000000000a';
update perfiles set nombre='Flor', nacimiento='2003-01-01', genero='Mujer', quiero_ver='{Chicos}', intenciones='{chongueo,seria}', tipo_chongueo='fijo', barrio_id='nueva-cordoba', fotos='{b/1.jpg,b/2.jpg}', reglas_aceptadas_at=now(), preguntas='{"fernet":"Bien cargado","mona":"No"}', selfie_estado='verificada', en_cordoba_hasta=now()+interval '14 days' where id='00000000-0000-0000-0000-00000000000b';
insert into perfil_lugares values ('00000000-0000-0000-0000-00000000000a','antares'),('00000000-0000-0000-0000-00000000000a','sarmiento'),('00000000-0000-0000-0000-00000000000b','antares');

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select set_config('request.jwt.claim.role','authenticated',false);
select nombre, edad, cercania, lugares_en_comun, preguntas_en_comun, puntaje from descubrir('citas');
select 'amigos deck count', count(*) from descubrir('amigos');
select 'like A->B', swipear('00000000-0000-0000-0000-00000000000b','citas',true);
select count(*) as perfiles_visibles from perfiles;
do $$ begin update perfiles set selfie_estado='pendiente' where id=auth.uid(); raise notice 'FAIL: could self-verify'; exception when others then raise notice 'OK blocked: %', sqlerrm; end $$;
do $$ begin update perfiles set nacimiento='2010-01-01' where id=auth.uid(); raise notice 'FAIL'; exception when others then raise notice 'OK blocked: %', sqlerrm; end $$;

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
select 'like B->A match', swipear('00000000-0000-0000-0000-00000000000a','citas',true) is not null;
select nombre, edad, barrio, ultimo_mensaje from mis_matches();
do $$ declare m uuid; begin select id into m from matches limit 1;
  begin insert into mensajes (match_id, autor, texto) values (m, auth.uid(), 'pasame tu ig @florcita'); raise notice 'FAIL'; exception when others then raise notice 'OK blocked: %', sqlerrm; end;
  begin insert into mensajes (match_id, autor, texto) values (m, auth.uid(), 'mi cel 351 555 1234'); raise notice 'FAIL'; exception when others then raise notice 'OK blocked: %', sqlerrm; end;
  insert into mensajes (match_id, autor, texto) values (m, auth.uid(), '¡Hola! Vi que también vas a Antares, jaja');
  perform proponer_plan(m, 'antares', 'Viernes · 21:30');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select aceptar_plan((select id from matches limit 1));
select plan_lugar_id, plan_estado, vence_at from matches;
select nombre, lugares_en_comun from perfil_de_match((select id from matches limit 1));
select likes_de_hoy();
select ultimo_mensaje from mis_matches();
reset role;
update perfiles set politica_activa=true, politica='Peronista' where id='00000000-0000-0000-0000-00000000000a';
update perfiles set politica_activa=false where id='00000000-0000-0000-0000-00000000000a';
select politica, politica_consentida_at from perfiles where id='00000000-0000-0000-0000-00000000000a';
do $$ begin update perfiles set nacimiento='2015-01-01' where id='00000000-0000-0000-0000-00000000000b' ; exception when others then raise notice 'OK minor/birth blocked: %', sqlerrm; end $$;
-- discreet mode: C is discreet, should be hidden from A unless C liked A
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000c');
update perfiles set nombre='Cami', nacimiento='1998-01-01', genero='Mujer', quiero_ver='{Chicos}', intenciones='{chongueo}', tipo_chongueo='circunstancial', barrio_id='centro', fotos='{c/1.jpg,c/2.jpg}', reglas_aceptadas_at=now(), selfie_estado='verificada', en_cordoba_hasta=now()+interval '14 days', modo_discreto=true where id='00000000-0000-0000-0000-00000000000c';
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select 'discreta oculta', count(*) from descubrir('citas');
reset role;
insert into swipes values ('00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000000a','citas',true);
set role authenticated;
select 'discreta visible tras su like', array_agg(nombre) from descubrir('citas');
-- Notificaciones: sin secretos en Vault no se llama a nada; con secretos, cada evento llama a "notificar"
reset role;
select 'avisos sin configurar', count(*) from net.llamadas;
insert into vault.secretos values ('project_url', 'https://ejemplo.supabase.co'), ('notificar_secreto', 's3creto');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select registrar_dispositivo('ExponentPushToken[abc123]', 'android');
do $$ begin perform registrar_dispositivo('cualquier-cosa', 'android'); raise notice 'FAIL'; exception when others then raise notice 'OK dispositivo invalido: %', sqlerrm; end $$;
select 'like A->C (match)', swipear('00000000-0000-0000-0000-00000000000c','citas',true) is not null;
insert into mensajes (match_id, autor, texto) select id, auth.uid(), 'Hola Cami' from matches where persona_b = '00000000-0000-0000-0000-00000000000c' or persona_a = '00000000-0000-0000-0000-00000000000c';
select proponer_plan((select id from matches where '00000000-0000-0000-0000-00000000000c' in (persona_a, persona_b)), 'vidon', 'Jueves · 21:00');
reset role;
select 'aviso', body->>'evento' as evento, headers->>'x-notificar-secreto' as secreto, url from net.llamadas order by id;
select 'dispositivos', count(*) from dispositivos;
