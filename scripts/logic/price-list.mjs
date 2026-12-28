import { Pricing } from "./pricing.mjs";

/**
 * Pure lookups in the world price list: entries `{name, category, price}`.
 * Menu entries are free text, so they match by category and name.
 */
export class PriceList {
  static #plain(value) {
    return String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  }

  static find(list, entry) {
    return list.find(e => e.category === entry.category && PriceList.#plain(e.name) === PriceList.#plain(entry.name));
  }

  static price(list, entry) {
    const price = PriceList.find(list, entry)?.price;
    return Pricing.isPrice(price) ? price : null;
  }

  /** @returns {object[]} A new list with the price set; an invalid price removes the entry. */
  static set(list, entry, price) {
    const hit = PriceList.find(list, entry);
    const rest = list.filter(e => e !== hit);
    if (!Pricing.isPrice(price)) return rest;
    return [...rest, { name: String(entry.name).trim(), category: entry.category, price }];
  }

  /** Whether every word of the search occurs in the text, in any order. */
  static matches(text, query) {
    const target = PriceList.#plain(text);
    return PriceList.#plain(query).split(/\s+/).every(word => target.includes(word));
  }

  /** Base price on a menu: the house's own price, else the world list, else the item's own price. */
  static base(list, entry) {
    if (Pricing.isPrice(entry.price)) return entry.price;
    return PriceList.price(list, entry) ?? (Pricing.isPrice(entry.itemPrice) ? entry.itemPrice : null);
  }
}
