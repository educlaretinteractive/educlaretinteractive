#!/usr/bin/env bash
# Regenera <pista>_track_edges.json de todas las pistas.
cd "$(dirname "$0")/.." || exit 1
G="${GODOT:-/c/Users/Joan/Desktop/Godot_v4.8-stable_win64.exe}"
for f in assets/PACK_JUEGO_CLAUDE/*_track.glb; do basename "$f" _track.glb; done |
	xargs -P 4 -I{} bash -c "'$G' --headless --fixed-fps 60 --path . -s tools/map_edges.gd -- {} 2>&1 | grep -E 'MAPPED|ERROR'"
