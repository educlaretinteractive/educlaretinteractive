#!/usr/bin/env bash
# Todas las pistas en todas las lineas; muestra solo lo que no sale limpio.
cd "$(dirname "$0")/.." || exit 1
out=$(bash tests/run_all.sh center left right wander 2>&1 | grep -E "^RESULT|SCRIPT" | sort)
echo "limpias: $(echo "$out" | grep -cE ' OK .*resp=0 ') / $(echo "$out" | grep -c '^RESULT')"
echo "$out" | grep -vE " OK .*resp=0 "
