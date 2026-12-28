/**
 * Prices of the ready-made houses in D&D 5e, in copper pieces, close to the Player's Handbook
 * (ale 4 cp, a modest room 5 sp, a wealthy one 2 gp). Keys as in `tavern/presets.mjs`.
 */
export const DND5E_PRICES = Object.freeze({
  badger: { ale: 4, cider: 6, mead: 20, bread: 2, stew: 20, pie: 30, ration: 50, loft: 10, chamber: 50 },
  anchor: { grog: 4, rum: 30, captain: 200, chowder: 30, fish: 50, hardtack: 20, hammock: 7, cabin: 50 },
  linden: { white: 50, red: 100, cellar: 1000, soup: 50, roast: 300, tart: 60, room: 200, suite: 400 },
  cart: { stout: 4, spirit: 20, dumplings: 10, sausage: 20, pack: 50, bunk: 10 },
  // Articles of `logic/catalog.mjs` that no ready-made house has.
  catalog: {
    lager: 4, wheat: 6, bock: 10, houseWine: 20, water: 1, milk: 2, juice: 5, tea: 2,
    cheese: 20, eggs: 10, porridge: 3, cake: 8, single: 50, double: 80
  }
});
