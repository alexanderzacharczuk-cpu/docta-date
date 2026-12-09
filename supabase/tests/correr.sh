#!/usr/bin/env bash
# Crea una base de prueba, aplica la migración y los datos, y corre las pruebas.
set -euo pipefail
cd "$(dirname "$0")/.."
PG="psql -h ${PGHOST:-/tmp} -p ${PGPORT:-5499} -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q"
$PG -c "drop database if exists docta_test" -c "create database docta_test"
$PG -d docta_test -f tests/stub_supabase.sql 2>/dev/null
$PG -d docta_test -f migrations/20261209000000_init.sql
$PG -d docta_test -f seed.sql
psql -h ${PGHOST:-/tmp} -p ${PGPORT:-5499} -U ${PGUSER:-postgres} -d docta_test -f tests/pruebas.sql 2>&1 | grep -E "NOTICE|ERROR|discreta|puntaje|Flor|Agus"
