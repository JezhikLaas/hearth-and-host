# Hearth & Host

Taverns with a face for Foundry VTT v14 and Daggerheart. The GM builds them; players step in, meet the host,
read the menu and order. The sister module of *Bazaar & Barter*, with the same look and handling.

## Requirements
- Daggerheart system
- Module *Daggerheart: Campaign Currency*

Optional: *World & Campaign Builder* (names and portraits of staff), *NPC Trackers* (attitude),
*Bazaar & Barter* (shared regions and character places).

## Use
The beer mug button in the token controls opens the manager (GM) or the taverns (players).

1. **Administration** page: create a tavern, then edit it (tavern, staff, menu, attitude).
2. Open it with the door button on the **Taverns** page.
3. Orders wait for the GM unless the tavern is set to serve without confirmation.

Food and drink are only paid for. Menu entries made from items (drag and drop) end up in the inventory.

A person taken from the Campaign Builder shows its name and portrait. Name or picture entered in the tavern
win over it. The description is always the tavern's own, so nothing secret from the Campaign Builder reaches
players. A copy of name and picture path is kept in case the entry cannot be read.

## Running a house
- **Instant tavern:** *Simple*, *Decent* or *Fine* on the **Taverns** page makes an open tavern in the region
  shown, ready to be shown to the players. From a macro:
  `game.modules.get("hearth-and-host").api.createQuick("decent")`.
- **Ready-made houses:** pick one of four on the **Administration** page.
- **Business** page of a tavern: opening hours, rooms, till and restock.
- **Menu:** an empty stock is unlimited. For rooms the number is how many there are.
- **Rooms:** guests order nights; the room is free again after the check-out time. No effect on resting.
- **Ledger:** orders can be taken back.

## Not yet in this version
Rounds and split bills, haggling, templates, export and import.

## Artwork
The paintings of the ready-made houses are **AI-generated** and not covered by the MIT license; they may only
be shared non-commercially, see `assets/NOTICE.md`.

## Credits
A module by [Domla Foundry Hosting](https://foundry.domla.de/en). Code: MIT. Font Cinzel: OFL, see `assets/fonts/OFL.txt`.
