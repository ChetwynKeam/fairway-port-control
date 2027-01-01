#!/bin/bash
# more days: test/more.sh <first seed>
cd "$(dirname "$0")"; s=${1:-21}; i=0; for a in "sw busy 6" "ne busy 9" "gale busy 12" "calm busy 7" "fog busy 11" "ne busy 15" "sw busy 12" "gale busy 5"; do echo "6 $a $((s+i))"; i=$((i+1)); done | xargs -P 4 -I{} sh -c 'node engine.cjs {} 2>&1 | grep -E "busy|^inc|^done|at [0-9]|dep |rror"|cut -c1-300'
