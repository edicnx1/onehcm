#!/usr/bin/env bash
# restore.sh — restore the bundled seed dump into a fresh local Postgres.
#
# Usage:
#   ./restore.sh                           # docker compose stack (default)
#   PG_TARGET=local ./restore.sh           # use an existing localhost:5432
#   PG_TARGET=docker NAME=seeg-pg-dev ./restore.sh
#
# After this completes, the dev backend can connect with the credentials in
# `backend/Seeg.Api/appsettings.json` (seeg_api / seeg_api_ro).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SEED_GZ="$HERE/seed.sql.gz"
SEED_SQL="$HERE/seed.sql"
NAME="${NAME:-seeg-pg-dev}"
PG_TARGET="${PG_TARGET:-docker}"
PG_PWD="${PG_PWD:-ChangeMe_2026}"

if [[ ! -f "$SEED_GZ" && ! -f "$SEED_SQL" ]]; then
    echo "ERROR: no seed file found in $HERE" >&2; exit 1
fi

if [[ "$PG_TARGET" == "docker" ]]; then
    if ! docker ps -a --format '{{.Names}}' | grep -qx "$NAME"; then
        echo "Starting fresh PostgreSQL 16 container '$NAME'..."
        docker volume create "${NAME}-data" >/dev/null
        docker run -d --name "$NAME" \
            -p 5432:5432 \
            -e POSTGRES_USER=seeg \
            -e POSTGRES_PASSWORD="$PG_PWD" \
            -e POSTGRES_DB=seeg \
            -v "${NAME}-data":/var/lib/postgresql/data \
            postgres:16
    else
        docker start "$NAME" >/dev/null
    fi
    echo "Waiting for PostgreSQL..."
    for i in $(seq 1 60); do
        if docker exec "$NAME" pg_isready -U seeg -d seeg >/dev/null 2>&1; then break; fi
        sleep 1
    done
    PSQL=(docker exec -i "$NAME" psql -U seeg -d seeg -v ON_ERROR_STOP=1 -q)
    PSQL_ADMIN=(docker exec -i "$NAME" psql -U seeg -d postgres -v ON_ERROR_STOP=1 -q)
else
    : "${PGHOST:=localhost}" "${PGPORT:=5432}" "${PGUSER:=seeg}" "${PGDATABASE:=seeg}"
    export PGHOST PGPORT PGUSER PGDATABASE PGPASSWORD="${PGPASSWORD:-$PG_PWD}"
    PSQL=(psql -v ON_ERROR_STOP=1 -q)
    PSQL_ADMIN=(psql -d postgres -v ON_ERROR_STOP=1 -q)
fi

echo "Resetting database 'seeg' (DROP + CREATE)..."
"${PSQL_ADMIN[@]}" -c "DROP DATABASE IF EXISTS seeg WITH (FORCE);"
"${PSQL_ADMIN[@]}" -c "CREATE DATABASE seeg OWNER seeg;"

# Drop legacy roles if they exist (the seed re-creates them); ignore errors
"${PSQL_ADMIN[@]}" <<'SQL' || true
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT rolname FROM pg_roles
              WHERE rolname IN ('seeg_app_ro','seeg_app_rw','seeg_engine','seeg_etl','seeg_reporter',
                                'seeg_api','seeg_api_ro','seeg_engine_svc','seeg_etl_svc','seeg_bi') LOOP
        BEGIN
            EXECUTE format('REASSIGN OWNED BY %I TO seeg', r.rolname);
            EXECUTE format('DROP OWNED BY %I CASCADE', r.rolname);
            EXECUTE format('DROP ROLE %I', r.rolname);
        EXCEPTION WHEN others THEN NULL;
        END;
    END LOOP;
END $$;
SQL

echo "Loading seed (this takes ~10-30 s)..."
if [[ -f "$SEED_SQL" ]]; then
    "${PSQL[@]}" < "$SEED_SQL"
else
    gunzip -c "$SEED_GZ" | "${PSQL[@]}"
fi

echo
echo "Done. Quick sanity check:"
"${PSQL[@]/-q/}" -c "
    SELECT 'employees'    AS what, count(*) FROM hr.employee
    UNION ALL SELECT 'payslips',     count(*) FROM pay.payslip
    UNION ALL SELECT 'payslip_lines', count(*) FROM pay.payslip_line
    UNION ALL SELECT 'periods',      count(*) FROM pay.period;"
echo
echo "Connection string for the C# backend:"
echo "  Host=localhost;Port=5432;Database=seeg;Username=seeg_api;Password=change-me-api"
