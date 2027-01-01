# Fairway Port Control: standing instructions

Rules that apply to every port, existing and future.

## Scope, from the owner
- Works like Clearway ATC and to that detail: satellite and OpenStreetMap maps, route planning, every step of a movement.
- One shared engine, one profile and map for each port. Anything particular to a port goes in `src/ports/<id>.js`, not in the engine.
- The game goes well beyond the breakwaters: ships are slowed and re-routed on approach and when leaving.
- A port is all of its traffic: ferries, cargo, cruise, marina, and craft sheltering from bad weather.
- Loading, unloading and road traffic in the port are part of the game. The AI can run any position.

- The website looks and is laid out like Clearway's: real pages for home, ports, each port, tutorial, career and credits, light by default.
- Every ship shows its past track. Breakwaters and piers show at every zoom.
- Entrance signals follow the clearances, and Port Control can also set them by hand. Everything that lets a ship through must ask `S.ent[e].mode`.
- On a phone the panel drags down out of the way to leave the whole chart.

## Working on it
- Edit `src/` and run `python3 build.py`. Never edit the pages in `docs/`: they are built, and they are what gets served. Commit both.
- The tiles in `docs/<id>/tiles` come from `tools/`. Their source data is not in the repository.
- Scripts are joined into one file, so top-level names are shared between files.
- Run the tests in the README after any engine change: no contacts, nothing stuck, nothing aground, every exercise finishes.
- After changing a berth, look at a ship on it at close zoom.
- Say what is representative or invented. Don't present it as real, and keep the map credits on the chart.
