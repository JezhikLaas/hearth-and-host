# CLAUDE.md – hearth-and-host

Tavern module for Foundry v14 / Daggerheart, D&D 5e and Call of Cthulhu 7e (system id `CoC7`). Concept: project doc `taverns/KONZEPT.md`.
Conventions as in `bazaar-and-barter` (vanilla ES modules, ApplicationV2, i18n en+de under `HEARTH.*`,
code and comments in English, discussion in German). Code started as an adapted copy of bazaar-and-barter.

## Corporate identity (binding)
`styles/domla.css` and `assets/fonts/` are byte-identical to bazaar-and-barter. Module CSS (`hearth.css`) uses
the `--domla-*` variables only. Windows and dialogs carry the class `domla`.

## Architecture
- One tavern = one JournalEntry (ownership none) with flag `hearth-and-host.tavern`, normalized by `TavernModel`.
- Players never write taverns. `service/net.mjs` asks the active GM; `OrderService` answers and executes.
  Without a GM players can only look.
- A visit: `tavern.guests` (who is inside, one house per character) and `tavern.tab` (unsettled lines).
  Ordering moves no money. The GM settles or discards the tab by hand; the ledger holds closed tabs.
- `OrderService.summon` (GM) moves all player-owned characters into a house and sends each logged-in player the
  `summoned` event. `PlayerTavern.open()` without a house jumps to the one the character is in.
- Menu articles to pick from: `logic/catalog.mjs` (shipped) plus the world setting `stock` (GM's own), shown by
  `apps/catalog-picker.mjs`. New entries go to the top of the menu.
- The editor saves on change; buttons keep the focus on mousedown and call `#commit()` before changing data.
- `scripts/logic/` is pure and unit tested: `npm test`.
- System knowledge only in `integration/` adapters (`system.mjs` picks one; amounts are integers in the smallest
  coin). Money is typed through `apps/money-field.mjs` + `templates/money.hbs`. `money*`, `coins.mjs` and
  `dnd5e-price.mjs` are copies of the files in bazaar-and-barter; keep them in step.
- Outside knowledge lives in one file each under `integration/`: Daggerheart + currency, NPC Trackers,
  Campaign Builder, Bazaar & Barter (`places.mjs`, its `api.places`).
- Staff: `ref` = Campaign Builder entry UUID; own `name`/`img` win, `refName`/`refImg` are the fallback copy.
  A linked host's UUID is also the NPC Trackers key.

## Game time and rooms
`tavern/tavern-clock.mjs` runs on `updateWorldTime` (active GM): opening hours, restock, expired bookings.
A booking holds one room of a menu entry until `until` (world seconds). The `qty` of a room entry is its capacity.
Tab lines hold everything `OrderService.strike` needs to take stock, room and items back.

## Instant tavern (soft requirement: the GM must be able to improvise quickly)
`logic/quick.mjs` rolls, `tavern/quick-tavern.mjs` creates. Texts and prices of wares come from `PRESETS`;
signs are `assets/signs/<noun>.svg`. Keep it at one click, no dialog.

## Status
1.0.0 (Call of Cthulhu 7e): unit tests and a run with stubbed Foundry pass; not yet tried in a real CoC world.
0.3.0 (visit and tab): unit tests and a run with stubbed Foundry pass; reported working in Foundry on 2026-12-27.

Note: never name a template action `tab`, `close`, `toggleControls` or `copyUuid`; ApplicationV2 reserves them.

## Known limits
- Writes of actor, tavern and ledger are not atomic.

## Call of Cthulhu 7e
Pictures of the ready-made houses: `assets/houses/coc-<key>/`, signs in `assets/signs/`.
`integration/coc7-adapter.mjs` + `coc7-presets.mjs`; `logic/coc-money.mjs` is a copy of the file in
bazaar-and-barter. The module never writes money. Checked against the CoC7 9.2 sources and unit tested;
**not yet tried in a real world**.

## Modulseite (`hosting.json`)

- `hosting.json` holds the module's card texts and announcements for the hosting website (German and English). The
  release workflow checks it with `.github/hosting-check.jq` and attaches it to the release.
- Update it when the description or the requirements change. Add an announcement only for larger versions, never for
  bug fixes, and never change the id of a published one.
