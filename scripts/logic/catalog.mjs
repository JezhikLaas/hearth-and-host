/**
 * Pure data and lookups for articles to pick from: the shipped selection and the GM's own stock.
 */

/**
 * Shipped articles: [category, key, price in coins]. A key with a dot is a ware of a ready-made house
 * (`HEARTH.Preset.<house>.menu.<ware>`), the others are named under `HEARTH.Catalog.<key>`.
 */
export const CATALOG = Object.freeze([
  ["drink", "badger.ale", 1], ["drink", "lager", 1], ["drink", "wheat", 2], ["drink", "cart.stout", 1],
  ["drink", "bock", 3], ["drink", "badger.cider", 2], ["drink", "houseWine", 3], ["drink", "linden.white", 6],
  ["drink", "linden.red", 8], ["drink", "badger.mead", 3], ["drink", "anchor.grog", 1], ["drink", "anchor.rum", 3],
  ["drink", "cart.spirit", 2], ["drink", "water", 1], ["drink", "milk", 1], ["drink", "juice", 2], ["drink", "tea", 1],
  ["food", "badger.bread", 1], ["food", "cheese", 3], ["food", "eggs", 2], ["food", "porridge", 1],
  ["food", "badger.stew", 2], ["food", "linden.soup", 4], ["food", "anchor.chowder", 2], ["food", "cart.dumplings", 2],
  ["food", "cart.sausage", 3], ["food", "badger.pie", 4], ["food", "anchor.fish", 4], ["food", "linden.roast", 12],
  ["food", "cake", 2], ["food", "linden.tart", 6],
  ["goods", "badger.ration", 3], ["goods", "anchor.hardtack", 2], ["goods", "cart.pack", 4],
  ["room", "cart.bunk", 1], ["room", "badger.loft", 2], ["room", "single", 4], ["room", "double", 7],
  ["room", "linden.room", 15], ["room", "linden.suite", 40]
].map(([category, key, coins]) => Object.freeze({ category, key, coins })));

export class Stock {
  /** Two articles are the same if category and name match. */
  static key(entry) {
    return `${entry.category}:${String(entry.name ?? "").trim().toLowerCase()}`;
  }

  /** What of a menu entry is worth remembering: no id, and the full quantity instead of what is left. */
  static article(entry) {
    const { id, ...article } = entry;
    return { ...article, qty: entry.restock ?? entry.qty };
  }

  /** @returns {object[]} A new stock holding the entry, replacing one of the same name. */
  static add(stock, entry) {
    const article = Stock.article(entry);
    return [...stock.filter(a => Stock.key(a) !== Stock.key(article)), article];
  }

  static remove(stock, keys) {
    return stock.filter(a => !keys.includes(Stock.key(a)));
  }
}
