# Fairway Port Control

A port control simulator for the browser, built the way Clearway ATC is: one engine, one profile and map for each port. Ports: **Dover** and **Portsmouth** (with its naval base).
A game, not for navigation, and not connected with the ports, the Royal Navy or the ferry companies.

    python3 build.py            # src/ -> docs/ (the site, a page for each port, and its simulator at <port>/play/)
    python3 -m http.server -d docs 8000

`build.py --single dover out.html` writes one port as a page of its own (`tools/sheets.py dover tiles` makes the `tiles/` to put beside it).

## Putting it online
The built site is in `docs/`. In the repository's Settings, Pages, choose Deploy from a branch, `main`, `/docs`.
The microphone for spoken orders works there (Chrome, Edge or Safari).

## What is in it
| File | Does |
|---|---|
| `src/core.js` | geometry, clock, sun, tide from harmonic constituents, tidal stream, land mask |
| `src/nav.js` | tracks as curves, swinging, moving sideways, speed limits, look-ahead, closest approach |
| `src/sim.js` | ships, the day's visits, berths, clearances (`CMD`), signals, pilot, tugs, shelter and anchors, collision guard |
| `src/terminal.js` | lorries and cars on the mapped one-way roads, booths, lanes, ramps, loading, cargo, passengers |
| `src/ai.js` | the AI at each position (it uses the same commands), surprises and weather |
| `src/watch.js` | the watch as a game: ships that call again, which call is most urgent, berth trouble, targets |
| `src/harbour.js` | emergencies and harbour jobs (`S.jobs`, orders in `JOBACT`), and the position record for the replay |
| `src/marina.js` | moored boats that go out and come home, and where ferries are between visits |
| `src/shuttle.js` | local ferries that cross all day (`PORT.shuttles`): they need no orders and keep clear of ships |
| `src/naval.js` | warships (`PORT.naval`): the movement programme `S.moves`, closed channel `S.shut`, exclusion zones, escorts, moves between jetties, cold moves, the lock |
| `src/save.js` | a watch as text and back (`pack`, `unpack`) |
| `src/detail.js`, `src/replay.js` | moored boats, linkspans and emergencies on the chart; the replay |
| `src/phrase.js`, `src/radio.js` | typed and spoken orders, voices and sounds |
| `src/view.js`, `src/ui.js` | chart (satellite, map, radar), panels, passage and berth planners |
| `src/academy.js`, `src/ports/<id>.lessons.js` | how exercises run, and each port's own |
| `src/career.js` | the logbook and badges, shared by the simulator and the Career page |
| `src/site/`, `src/ports/<id>.site.json` | the website's styles and scripts, and a port's briefing page. The other pages' text is in `build.py` |
| `src/ports/<id>.js` | the port profile; `<id>.geo.js` is generated |

## Adding a port
1. `tools/ports/<id>.json`: origin, tile levels, sea seeds, road entries, check-in and border booths. Copy Dover's.
2. Fetch the map with `tools/osm.py`, find clear satellite days with `tools/scenes.py`, get their colours with `tools/sat.py` (near and wide), and put height data in `x/`.
3. `tools/ground.py` makes the tiles, then `tools/geo.py`, then `tools/roads.py` (it adds to geo's file) and `tools/walls.py` (breakwaters as outlines, so they show when zoomed out) make `<id>.geo.js`.
4. `src/ports/<id>.js`: channels, entrances, berths, routes, lanes, anchorages, timetable, ships, tide.
5. Write `src/ports/<id>.lessons.js` and list its exercises in `LESSON_IDS` (`src/career.js`). Write `src/ports/<id>.site.json` (copy Dover's) and add a line to `PORTS` in `build.py`.
6. `node tools/shots.cjs <id>` takes the pictures for the site.
7. Run the tests. Look at every berth with a ship on it at close zoom: hulls must lie beside the quay, not on it.

## Tests
Each runs for Dover, or for another port with `PORT=portsmouth` in front (`tugs.cjs` is for Dover only).
- `node test/stress.cjs [hours] [weather] [level] [start hour] [seed]`: every hull checked against the land and every other hull, and how long ships wait.
- `node test/ferries.cjs`: local ferries do not wait outside for more than an hour, and two never lie on one berth.
- `node test/orders.cjs [seed ...]`: two ships stopped close together get away from each other, and ships given one order after another do not get stuck.
- `test/all.sh`, `test/days.sh`, `test/more.sh <seed>`: the AI runs the port for hours in every weather. No contacts, nothing stuck, nothing aground.
- `node test/jobs.cjs [kind ...]`: every emergency and harbour job run to its end by the AI, by a player, and ignored.
- `node test/save.cjs`: a saved watch, opened again, goes on exactly as the one that never stopped.
- `node test/watch.cjs`: calling again, standing by, targets and berth help.
- `node test/lessons.cjs`: every exercise played through by its own commands, and typed orders.
- `node test/tugs.cjs move`: the extra tugs for a gale come, work and go. `node test/tugs.cjs <extra tugs> <seed> <start hour> <level>` shows how long ships wait.
- `node test/signals.cjs`: entrance signals set by hand.
- `node test/shot.cjs <dir>`: screenshots on a desktop and a phone, and any script errors.

## Lessons from Dover
- Ships waiting outside each need a place of their own beside the approach line, or one that is not cleared blocks the others.
- Ships leaving pass a different point outside the entrance (`away`) from ships coming in (`out`).
- Tugs are taken all at once or not at all; two ships with one tug each wait for ever.
- Small craft need real route finding (`wayBy`) and open-water points (`craft.via`). Heading straight for a ship left tugs stuck on the breakwater, and only a check of each tug job showed it.
- Two extra tugs in a gale (`craft.gale`) are enough; four did no better.
- A speed limit holds only until the next one in `lim`, so limits may rise again.

## Lessons from Portsmouth
- One narrow entrance: ships may meet in the wide part (`pass`, metres from the gap), so inbound and outbound tracks are apart (`chan`/`chanOut`, `inner`/`innerOut`).
- Distances that suit Dover's wide harbour stop everything in a narrow one. They are in `PORT.zone` (`gap`, `near`, `yield`, `swap`).
- Before the channel closes for a carrier, refuse everyone who would not be clear in time. Without that the carrier waited an hour for the last one.
- Ships going the same way may follow a carrier well astern (`followAt` in `src/naval.js`), timed to reach the entrance ten minutes after it. Waiting for the channel to open first cost each of them half an hour.
- A ship must keep back from one that is turning round ahead of it, not only from one on its track.
- Ferries of one route that share a landing place leave together or wait for each other. If the wind stops the service, the one alongside still sails when the other is waiting outside for its berth.

## What is real and what is not
Portsmouth, from published sources: layout (OpenStreetMap), channels 11 and 12, the closed channel for the carriers, the 250, 100 and 50 metre zones, passing areas, the small boat channel, the speed limit, jetty codes and the form of the movement programme. Representative or invented: where each ship lies, every naval move and its time, wind and tide limits, tug and escort numbers, entrance signals, timetables, visiting warships, cargo and cruise ships, all emergencies.

Dover:
From published sources: harbour layout, buoys, lights and lanes (OpenStreetMap), VHF channels, three-light entry signals, asking leave before entering or leaving, the one-mile limit, ferries berthing stern to.
Representative: timetable, loads, berth depths, wind limits, tug use, tide heights to about a few decimetres, anchorage positions. Invented: names of cruise, cargo, passing and small craft, and of the gale tugs, fuel barge and dredger. All emergencies, and where the rescue and work boats lie, are made up. No live ship positions.

Reading: [King's Harbour Master Portsmouth](https://www.royalnavy.mod.uk/khm/portsmouth), [Southampton VTS](https://www.southamptonvts.co.uk/), [Solent Handbook](http://www.solenthandbook.com/harbours.php?h=108&n=portsmouth-gosport), [Dover Port Control](https://www.noonsite.com/business/dover-port-control/), [Dover marina and harbour notes](https://www.visitmyharbour.com/harbours/channel-east/dover-marina/), MAIB report on *Pride of Provence* (2003), [cruise berths](https://www.cruiseeurope.com/port-information/dover).

## Licences
Contains modified Copernicus Sentinel data 2023-2026. Contains Environment Agency information © Environment Agency and database right (Open Government Licence v3). Layout and map © OpenStreetMap contributors (ODbL).
