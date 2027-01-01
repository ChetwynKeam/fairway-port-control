#!/bin/bash
# the AI runs the port in every kind of weather: nothing may collide, run aground or get stuck
cd "$(dirname "$0")"; for w in sw gale ne fog calm; do timeout 110 node engine.cjs ${1:-6} $w ${2:-busy} ${3:-6} ${4:-3} > /tmp/fw_$w.txt 2>&1 & done; wait; cat /tmp/fw_{sw,gale,ne,fog,calm}.txt | cut -c1-${5:-1300}
