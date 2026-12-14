#!/usr/bin/env bash
# Recorre cada atajo/ruta alternativa (race_*/centre_*) de cada pista.
cd "$(dirname "$0")/.." || exit 1
G="${GODOT:-/c/Users/Joan/Desktop/Godot_v4.8-stable_win64.exe}"
for f in assets/PACK_JUEGO_CLAUDE/*_track.glb; do
	id=$(basename "$f" _track.glb)
	grep -ohE '=== SPLINE (race|centre)_[0-9]+' "assets/PACK_JUEGO_CLAUDE/${id}_track_splines.txt" |
		awk -v id="$id" '$3 != "centre_001" {print id, $3}'
done | xargs -P 4 -n 2 bash -c 'out=$(timeout 500 "'"$G"'" --headless --fixed-fps 60 --path . -s tests/drive_track.gd -- "$0" center "$1" 2>&1); echo "$out" | grep -E "^RESULT|SCRIPT ERROR" || echo "RESULT $0 CRASH route=$1"'
