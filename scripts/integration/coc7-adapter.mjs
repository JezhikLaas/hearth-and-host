import { MODULE_ID, SETTINGS } from "../constants.mjs";
import { CocMoney, DECIMAL_FORMATS } from "../logic/coc-money.mjs";
import { BaseAdapter } from "./base-adapter.mjs";
import { COC7_CATALOG, COC7_PRESETS, COC7_QUICK } from "./coc7-presets.mjs";

/**
 * The only place that knows about Call of Cthulhu 7th edition (system `CoC7`). Money is counted in cents.
 * The module only reads the sheet; the Keeper settles tabs by hand.
 */
export class Coc7Adapter extends BaseAdapter {
  static id = "CoC7";

  static itemTypes = Object.freeze(["item", "weapon", "armor", "book"]);

  static stackable = Object.freeze(["item"]);

  static textRoot = "HEARTH.CoC";

  static unavailableError = "";

  static get available() {
    return true;
  }

  static get denominations() {
    return [
      { key: "dollar", label: "$", name: game.i18n.localize("HEARTH.CoC.dollar"), value: 100 },
      { key: "cent", label: "¢", name: game.i18n.localize("HEARTH.CoC.cent"), value: 1 }
    ];
  }

  static formatMoney(value) {
    return CocMoney.format(value);
  }

  static get era() {
    return game.settings.get(MODULE_ID, SETTINGS.COC_ERA);
  }

  /** Cash or spending level in cents, typed or derived from Credit Rating; null if unreadable. */
  static #amount(actor, field, kind) {
    const system = actor.system;
    if (!DECIMAL_FORMATS.includes(system.monetary.format)) return null;
    if (!system.flags.manualCredit) {
      const rating = Number(actor.creditRatingSkill?.system.value) || 0;
      return CocMoney.fromRating(system.monetary.values, rating, kind);
    }
    return CocMoney.parse(system.monetary[field], system.monetary.symbol);
  }

  static wealth(actor) {
    return Coc7Adapter.#amount(actor, "cash", "cash") ?? 0;
  }

  /** Cash and spending level as the sheet has them, or as typed if that is not a plain number. */
  static wealthText(actor) {
    const monetary = actor.system.monetary;
    const text = (field, kind) => {
      const value = Coc7Adapter.#amount(actor, field, kind);
      return value === null ? String(monetary[field] ?? "").trim() || "–" : CocMoney.format(value, monetary);
    };
    return game.i18n.format("HEARTH.CoC.wealth", {
      cash: text("cash", "cash"), spending: text("spendingLevel", "spending")
    });
  }

  static quantity(item) {
    return item.type === "item" ? item.system.quantity ?? 1 : 1;
  }

  static itemPrice(item) {
    const price = CocMoney.parse(item.system?.price?.[Coc7Adapter.era]);
    return price > 0 ? price : null;
  }

  /** Ready-made prices are dollars per era. */
  static presetPrice(house, ware, dollars) {
    return Math.round(dollars[Coc7Adapter.era] * 100);
  }

  static presetCash(dollars) {
    return dollars * 100;
  }

  /** Wares without a price in this era are not on the menu. */
  static presetMenu(preset) {
    return preset.menu.filter(([, , dollars]) => dollars[Coc7Adapter.era] !== undefined);
  }

  static get presets() {
    return COC7_PRESETS;
  }

  static get catalog() {
    return COC7_CATALOG.filter(a => a.coins[Coc7Adapter.era] !== undefined);
  }

  static get quickData() {
    return COC7_QUICK;
  }
}
