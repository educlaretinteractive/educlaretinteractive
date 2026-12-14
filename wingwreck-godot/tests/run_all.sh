#!/usr/bin/env bash
# Recorre todas las pistas en las lineas indicadas. Uso: tests/run_all.sh [lineas...]
cd "$(dirname "$0")/.." || exit 1
G="${GODOT:-/c/Users/Joan/Desktop/Godot_v4.8-stable_win64.exe}"
LINES="${*:-center}"
for line in $LINES; do
	for f in assets/PACK_JUEGO_CLAUDE/*_track.glb; do
		id=$(basename "$f" _track.glb)
		echo "$id $line"
	done
done | xargs -P 4 -n 2 bash -c 'out=$(timeout 500 "'"$G"'" --headless --fixed-fps 60 --path . -s tests/drive_track.gd -- "$0" "$1" 2>&1); echo "$out" | grep -E "^(RESULT|  resp)|SCRIPT ERROR" || echo "RESULT $0 CRASH line=$1"'
