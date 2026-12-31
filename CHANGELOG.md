# Changelog

## 1.0.0 - 2026-12-31
- Call of Cthulhu 7th edition (system `CoC7`): menus and tabs in dollars and cents, world setting for the era
  (1920s or modern day), four ready-made houses with pictures and people, instant taverns and a
  selection of articles.
- Corrected notice: the AI-generated pictures may also be used and shared commercially.

## 0.6.0 - 2026-12-28
- Menu: pick drinks, food and rooms from a shipped selection, and keep your own articles in a stock to reuse in
  any tavern.
- New menu entries appear at the top of the menu with the cursor in their name.
- Players click a picture in the tavern to see it large.
- Fixed: a button in the tavern editor or the price list needed a second click after typing in a field.

## 0.5.0 - 2026-12-28
- Bring all characters into a tavern with one button. Logged-in players get the tavern window to order from, or pass with "Nothing, thanks". The beer mug button later leads straight back to the tavern the character is in.
- Send everyone out of a tavern with one button; the tab stays.

## 0.4.0 - 2026-12-28
- D&D 5e (system 6.1 or newer): coins of the character sheet, fitting item types, own prices for the ready-made  houses and instant taverns, item prices as fallback on the menu. Campaign Currency is only needed in Daggerheart.
- Prices, tills and the amount paid are typed as one number per coin, in both systems.

## 0.3.0 - 2026-12-27
- A visit works like at the table: characters enter and leave, orders are served at once and written on the
  tavern's tab, and the GM settles it by hand (pay, discard, strike single lines). The GM is told when the last guest leaves or the house closes with an open tab.
- Removed: GM confirmation of single orders, payment when ordering, ordering without a GM, undo in the ledger
  and the "served from" setting (hostile guests are not served). Orders still waiting from 0.2.0 are dropped.

## 0.2.0
- Instant tavern: one click per price class on the Taverns page gives an open tavern with a random name and
  sign, host, menu and rooms. Also `api.createQuick(class, region)`.
- Rooms: price per night, limited number, freed after check-out time. No effect on resting.
- Opening hours that follow game time; a manual toggle lasts until the next opening or closing time.
- Till and restock every few days; limited portions per menu entry.
- Undo in the ledger: money, items, stock, room and till. Orders from 0.1.0 cannot be undone.
- Four ready-made houses with signs. Exterior, interior and portraits for all four (AI-generated, non-commercial).

## 0.1.0
- First version: tavern management with regions, host and staff (own data or from the World & Campaign Builder),
  menu with drinks, food and goods, ordering with GM confirmation (also while the GM is away), attitude prices,
  world price list and ledger.
- Shares hidden regions and character places with Bazaar & Barter.
