# Fairway Port Control: standing instructions

Rules that apply to every port, existing and future.

## Scope, from the owner
- Works like Clearway ATC and to that detail: satellite and OpenStreetMap maps, route planning, every step of a movement.
- One shared engine, one profile and map for each port. Anything particular to a port goes in `src/ports/<id>.js`, not in the engine.
- The game goes well beyond the breakwaters: ships are slowed and re-routed on approach and when leaving.
- A port is all of its traffic: ferries, cargo, cruise, marina, and craft sheltering from bad weather.
- Loading, unloading and road traffic in the port are part of the game. The AI can run any position.

- The website looks and is laid out like Clearway's: real pages for home, ports, each port, tutorial, career and credits, light by default.
- Every ship shows its past track. Past tracks and the way ahead look like Clearway's: seven small squares behind each ship, a solid shaded track (by speed) for the selected one, and a moving dashed green line ahead of it with a dot and a label at the end. Breakwaters and piers show at every zoom.
- Entrance signals follow the clearances, and Port Control can also set them by hand. Everything that lets a ship through must ask `S.ent[e].mode`.
- Boats and ferries stay on the map: the marina is fairly full, boats leave their own berth and come home to it, and ferries lie at the far port between visits. Nothing just appears or vanishes in sight.
- Ramps are drawn and move: the linkspan lowers on to the ship, and vehicles use it.
- Portsmouth includes every naval movement: sailings, arrivals, shifts between jetties, cold moves under tow, the lock, ammunition, fuel, the closed channel, exclusion zones, tugs and escorts. They are made up: use only rules the harbour authority publishes for all mariners, and never real movement times.
- Small boats with people in danger are a rescue, never enforcement. Everyone is brought ashore safely.
- On a phone the panel drags down out of the way to leave the whole chart.

## Working on it
- Edit `src/` and run `python3 build.py`. Never edit the pages in `docs/`: they are built, and they are what gets served. Commit both.
- The tiles in `docs/<id>/tiles` come from `tools/`. Their source data is not in the repository.
- Scripts are joined into one file, so top-level names are shared between files.
- Run the tests in the README after any engine change: no contacts, nothing stuck, nothing aground, every exercise finishes.
- Everything in `S` must be plain data (no functions; name them in a table such as `FIXES`), because a watch is saved. Bump `SAVEV` in `src/save.js` when its shape changes, then run `test/save.cjs`.
- A new emergency or harbour job: `START`, `JOBACT`, `jobActs`, `jobText` and `jobStep` in `src/harbour.js`, then `test/jobs.cjs`.
- Run the tests for every port after an engine change (`PORT=portsmouth`).
- After changing a berth, look at a ship on it at close zoom.
- Say what is representative or invented. Don't present it as real, and keep the map credits on the chart.
