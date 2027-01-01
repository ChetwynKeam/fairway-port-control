#!/bin/bash
# eight different days and hours, AI at every position. Four at a time.
cd "$(dirname "$0")"; printf '%s\n' "12 sw normal 0 11" "8 gale normal 14 12" "8 ne busy 12 13" "8 fog normal 18 14" "12 calm quiet 13 15" "8 sw busy 15 16" "8 gale busy 10 17" "8 ne normal 2 18" | xargs -P 4 -I{} sh -c 'f=$(echo "{}"|tr " " _); node engine.cjs {} > /tmp/fx_$f.txt 2>&1'
for f in /tmp/fx_*_*_*.txt; do grep -vE "ALONGSIDE ARR|SEA ARR|OUT DEP|^live|^land \[\]" $f | cut -c1-${1:-700}; done
