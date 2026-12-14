#!/usr/bin/env bash
# Cuenta rebotes en todas las pistas. Uso: tests/bounce_all.sh [linea] [dir_proyecto]
cd "${2:-$(dirname "$0")/..}" || exit 1
G="${GODOT:-/c/Users/Joan/Desktop/Godot_v4.8-stable_win64.exe}"
for f in assets/PACK_JUEGO_CLAUDE/*_track.glb; do basename "$f" _track.glb; done |
	LINE="${1:-center}" G="$G" xargs -P 4 -n 1 bash -c 'timeout 500 "$G" --headless --fixed-fps 60 --path . -s tests/bounce.gd -- "$0" "$LINE" 2>&1 | grep -E "^BOUNCE|SCRIPT ERROR"' | sort
