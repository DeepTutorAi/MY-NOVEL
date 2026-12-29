#!/bin/bash
# blender.sh <script.py> <arguments...>: runs one painting script in Blender without a window. Call it from the theme's folder.
# Blender is $BLENDER, or the one on the PATH, or the usual place on Windows.
B="${BLENDER:-$(command -v blender || echo "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe")}"
mkdir -p wip; log="wip/$(basename "$1" .py).log"; start=$SECONDS
"$B" -b --factory-startup --python-exit-code 1 -P "$1" -- "${@:2}" > "$log" 2>&1; code=$?
grep -aE "^(PLATE|PAGE|T |took|done|grid|Traceback|  File|[A-Za-z]*Error)" "$log" | cut -c1-240 | tail -24
echo "$1 ${*:2}: exit $code after $((SECONDS - start)) s, full log in $log"; exit $code
