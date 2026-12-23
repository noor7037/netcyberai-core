#!/usr/bin/env bash
# C630 concurrency proofs on real PostgreSQL (test/mcp/pg-concurrency.test.ts). Makes a throwaway cluster in a temp
# folder, applies every migration, runs the test, then stops and deletes the cluster. No real data is touched.
# Needs PostgreSQL 15+ binaries (PG_BIN, else the Homebrew postgresql@17 path, else PATH).
set -euo pipefail
PG_BIN="${PG_BIN:-/opt/homebrew/opt/postgresql@17/bin}"
[ -x "$PG_BIN/initdb" ] || PG_BIN="$(dirname "$(command -v initdb)")"
DIR="$(mktemp -d)"; echo "cluster: $DIR"
PORT="${MCP_PG_PORT:-55433}"
trap '"$PG_BIN/pg_ctl" -D "$DIR/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
"$PG_BIN/initdb" -D "$DIR/data" -U postgres --auth=trust -E UTF8 --locale=C >/dev/null
LC_ALL=en_US.UTF-8 "$PG_BIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -c max_connections=200 -k $DIR" -l "$DIR/pg.log" -w start >/dev/null || { cat "$DIR/pg.log"; exit 1; }
MCP_PG_URL="postgresql://postgres@127.0.0.1:$PORT/postgres" npx vitest run test/mcp/pg-concurrency.test.ts "$@"
