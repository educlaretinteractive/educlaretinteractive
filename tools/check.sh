#!/bin/sh
# Syntax-checks every script, four at a time. usage: sh tools/check.sh <godot>
cd "$(dirname "$0")/.."
ls scripts/*.gd scripts/track/*.gd | xargs -P 4 -I{} sh -c '"$0" --headless --path . --check-only --script res://{} 2>&1 | grep "Parse Error" -A1 | grep -v "^--" | paste - - | grep "{}" | sed "s/SCRIPT ERROR: Parse Error: //; s/   at: GDScript::reload//" | cut -c1-190' "$1" | sort -u
