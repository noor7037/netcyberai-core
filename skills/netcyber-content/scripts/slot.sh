#!/bin/bash
# Runs a browser-heavy command when one of three machine-wide places is free, so many builders can work at once without
# overloading the computer. Usage: bash skills/netcyber-content/scripts/slot.sh node labs/scripts/smoke.mjs dimension
dir="${TMPDIR:-/tmp}/netcyber-slots"; mkdir -p "$dir"
while :; do
  for i in 1 2 3; do
    if mkdir "$dir/$i" 2>/dev/null; then
      echo $$ > "$dir/$i/pid"; trap 'rm -f "$dir/$i/pid"; rmdir "$dir/$i"' EXIT; "$@"; exit $?
    fi
    pid="$(cat "$dir/$i/pid" 2>/dev/null)"
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then rm -f "$dir/$i/pid"; rmdir "$dir/$i" 2>/dev/null; fi
  done
  sleep 2
done
