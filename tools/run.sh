#!/bin/sh
# usage: sh tools/run.sh <godot> <out dir> <job> [args]   runs tools/play.gd and prints only results and errors
g=$1; o=$2; shift 2; cd "$(dirname "$0")/.."; timeout ${T:-100} "$g" --path . --script tools/play.gd -- "$o" "$@" > "$o/$1_$2.log" 2>&1
grep "^ok \|SCRIPT ERROR\|ERROR: \|place\|frames\|at: .*res:" "$o/$1_$2.log" | grep -v "BUG: Unref\|leaked" | cut -c1-240 | sort | uniq -c | sort -rn | head -24
