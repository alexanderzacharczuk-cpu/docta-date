#!/usr/bin/env bash
# Crea una base de prueba, aplica las migraciones y los datos, y corre las pruebas.
# pg_net no existe en un Postgres común: el stub lo simula, así que salteamos su "create extension".
set -euo pipefail
cd "$(dirname "$0")/.."
CON="-h ${PGHOST:-/tmp} -p ${PGPORT:-5499} -U ${PGUSER:-postgres}"
PG="psql $CON -v ON_ERROR_STOP=1 -q"
$PG -c "drop database if exists docta_test" -c "create database docta_test"
$PG -d docta_test -f tests/stub_supabase.sql 2>/dev/null
for m in migrations/*.sql; do
  sed '/create extension if not exists pg_net/d' "$m" | $PG -d docta_test
done
$PG -d docta_test -f seed.sql
psql $CON -d docta_test -f tests/pruebas.sql 2>&1 | grep -E "NOTICE|ERROR|discreta|puntaje|Flor|Agus|aviso|dispositivo"
