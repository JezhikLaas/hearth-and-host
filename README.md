# Hearth & Host

Taverns with a face for Foundry VTT v14, for Daggerheart, D&D 5e and Call of Cthulhu 7e. The GM builds them; players step in, meet the host,
read the menu and order. The sister module of *Bazaar & Barter*, with the same look and handling.

## Installation

In Foundry's setup screen: **Add-on Modules → Install Module**, paste the manifest URL
of the latest release into the field at the bottom and click **Install**:

```
https://github.com/JezhikLaas/hearth-and-host/releases/latest/download/module.json
```

Then enable **Hearth & Host** in your world.

## AI Info
This module has been developed with the help of Claude Code.

## Requirements
- Daggerheart system with the module *Daggerheart: Campaign Currency*, or
- D&D 5e system 6.1 or newer (no extra module), or
- Call of Cthulhu 7th edition system (CoC7) 9.2 or newer (no extra module)

Optional: *World & Campaign Builder* (names and portraits of staff), *NPC Trackers* (attitude),
*Bazaar & Barter* (shared regions and character places).

## Use
The beer mug button in the token controls opens the manager (GM) or the taverns (players).

1. **Administration** page: create a tavern, then edit it (tavern, staff, menu, attitude).
2. Open it with the door button on the **Taverns** page.
3. Guests pick the tavern, **enter** with their character and order. Orders are served at once.

Or bring everyone at once: the group button of a tavern puts all characters a player owns inside, opens the
house and shows the order window to everyone logged in. **Nothing, thanks** closes it; the beer mug button opens
it again. The counterpart button sends everyone out; the tab stays.

**Filling the menu:** in the editor, **Pick from selection** lists drinks, food and rooms to tick. The bookmark
button of a menu entry keeps it in your own stock, which the selection then offers in every tavern of the world.

Ordering moves no money. It is written on the tavern's **tab**; hostile guests get nothing. Menu entries made
from items (drag and drop) end up in the inventory at once, rooms are occupied at once.

The receipt button of a tavern shows who is there, what everyone had and the total. **Pay** closes the tab and
books the amount you enter into the till; taking the money from the characters is up to you, however the table
settles it. **Discard** drops it, single lines can be struck. If the last guest leaves or the tavern closes while
something is owed, the GM is told.

Without a connected GM guests can look around, but not enter or order.

A person taken from the Campaign Builder shows its name and portrait. Name or picture entered in the tavern
win over it. The description is always the tavern's own, so nothing secret from the Campaign Builder reaches
players. A copy of name and picture path is kept in case the entry cannot be read.

Players click a picture to see it large.

## D&D 5e
Money is the coins on the character sheet, typed and shown as gold, silver and copper. Ready-made houses and
instant taverns use prices close to the Player's Handbook. An item dragged onto the menu without a price of the
house or the price list costs what the item itself says.

## Running a house
- **Instant tavern:** *Simple*, *Decent* or *Fine* on the **Taverns** page makes an open tavern in the region
  shown, ready to be shown to the players. From a macro:
  `game.modules.get("hearth-and-host").api.createQuick("decent")`.
- **Ready-made houses:** pick one of four on the **Administration** page.
- **Business** page of a tavern: opening hours, rooms, till and restock.
- **Menu:** an empty stock is unlimited. For rooms the number is how many there are.
- **Rooms:** guests order nights; the room is free again after the check-out time. No effect on resting.
- **Ledger:** the settled and discarded tabs.

## Not yet in this version
Haggling, templates, export and import.

## Artwork
The paintings of the ready-made houses are **AI-generated** and not covered by the MIT license; you may use
and share them, also commercially, see `assets/NOTICE.md`.

## Credits
A module by [Domla Foundry Hosting](https://foundry.domla.de/en). Code: MIT. Font Cinzel: OFL, see `assets/fonts/OFL.txt`.

## Call of Cthulhu 7th edition

Works with the [CoC7 system](https://github.com/Miskatonic-Investigative-Society/CoC7-FoundryVTT) 9.2 or newer.
Money is in dollars and cents; players see cash and spending level from their sheet, the Keeper settles tabs by
hand as usual. The world setting *Era* (1920s or modern day) picks prices and wares of the ready-made houses
(diner, speakeasy, boarding house, hotel), instant taverns and the selection of articles. Prices are rough guide
values. API keys for `createPreset`: `diner`, `speakeasy`, `boarding`, `hotel`.
