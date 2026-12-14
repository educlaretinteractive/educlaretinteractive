#!/usr/bin/env bash
# Una pista completa: 4 trazadas y todos sus atajos. Uso: tests/one_track.sh <pista>
cd "$(dirname "$0")/.." || exit 1
G="${GODOT:-/c/Users/Joan/Desktop/Godot_v4.8-stable_win64.exe}"
{
	for l in center left right wander; do echo "$1 $l -"; done
	grep -ohE '=== SPLINE (race|centre)_[0-9]+' "assets/PACK_JUEGO_CLAUDE/$1_track_splines.txt" |
		awk -v id="$1" '$3 != "centre_001" {print id, "center", $3}'
} | xargs -P 4 -n 3 bash -c 'out=$(timeout 500 "'"$G"'" --headless --fixed-fps 60 --path . -s tests/drive_track.gd -- "$0" "$1" "$2" 2>&1); echo "$out" | grep -E "^RESULT|SCRIPT ERROR" || echo "RESULT $0 CRASH $1 $2"' | sort
