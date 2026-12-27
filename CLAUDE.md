# CLAUDE.md – hearth-and-host

Tavern module for Foundry v14 / Daggerheart. Concept: project doc `taverns/KONZEPT.md`.
Conventions as in `bazaar-and-barter` (vanilla ES modules, ApplicationV2, i18n en+de under `HEARTH.*`,
code and comments in English, discussion in German). Code started as an adapted copy of bazaar-and-barter.

## Corporate identity (binding)
`styles/domla.css` and `assets/fonts/` are byte-identical to bazaar-and-barter. Module CSS (`hearth.css`) uses
the `--domla-*` variables only. Windows and dialogs carry the class `domla`.

## Architecture
- One tavern = one JournalEntry (ownership none) with flag `hearth-and-host.tavern`, normalized by `TavernModel`.
- Players never write taverns. `service/net.mjs` asks the active GM; `OrderService` answers and executes.
  `service/request-store.mjs`: book (world setting, GM) and inbox (user flag, never trusted).
- `scripts/logic/` is pure and unit tested: `npm test`.
- Outside knowledge lives in one file each under `integration/`: Daggerheart + currency, NPC Trackers,
  Campaign Builder, Bazaar & Barter (`places.mjs`, its `api.places`).
- Staff: `ref` = Campaign Builder entry UUID; own `name`/`img` win, `refName`/`refImg` are the fallback copy.
  A linked host's UUID is also the NPC Trackers key.

## Game time and rooms
`tavern/tavern-clock.mjs` runs on `updateWorldTime` (active GM): opening hours, restock, expired bookings.
A booking holds one room of a menu entry until `until` (world seconds). The `qty` of a room entry is its capacity.
Ledger lines (`lines`) hold everything `OrderService.undo` needs; it checks all before changing anything.

## Instant tavern (soft requirement: the GM must be able to improvise quickly)
`logic/quick.mjs` rolls, `tavern/quick-tavern.mjs` creates. Texts and prices of wares come from `PRESETS`;
signs are `assets/signs/<noun>.svg`. Keep it at one click, no dialog.

## Status
0.2.0: unit tests and a run with stubbed Foundry pass. Not yet tested in a real Foundry world.

Note: never name a template action `tab`, `close`, `toggleControls` or `copyUuid`; ApplicationV2 reserves them.

## Known limits
- A queued order whose price changed is declined; there is no counteroffer yet.
- Writes of actor, tavern and ledger are not atomic.
