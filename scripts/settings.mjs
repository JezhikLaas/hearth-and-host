import { LEDGER_LIMIT, MODULE_ID, SETTINGS } from "./constants.mjs";

/** World settings. Only GMs can write them. */
export class ModuleSettings {
  static register() {
    const hidden = (key, type, initial) => game.settings.register(MODULE_ID, key, {
      scope: "world", config: false, type, default: initial
    });
    hidden(SETTINGS.PRICE_LIST, Array, []);
    hidden(SETTINGS.LEDGER, Array, []);
    hidden(SETTINGS.STOCK, Array, []);
    hidden(SETTINGS.HIDDEN_REGIONS, Array, []);
    if (game.system.id === "CoC7") {
      game.settings.register(MODULE_ID, SETTINGS.COC_ERA, {
        scope: "world", config: true, type: String, default: "standard",
        choices: { standard: "HEARTH.CoC.Era.standard", modern: "HEARTH.CoC.Era.modern" },
        name: "HEARTH.Settings.cocEra.name", hint: "HEARTH.Settings.cocEra.hint"
      });
    }
    const bars = (key, initial) => game.settings.register(MODULE_ID, key, {
      scope: "world", config: true, type: String, default: initial,
      name: `HEARTH.Settings.${key}.name`, hint: `HEARTH.Settings.${key}.hint`
    });
    bars(SETTINGS.POSITIVE_BARS, "Sympathie, Sympathy");
    bars(SETTINGS.NEGATIVE_BARS, "Antipathie, Antipathy");
  }

  static get(key) {
    return game.settings.get(MODULE_ID, key);
  }

  static get priceList() {
    return foundry.utils.deepClone(ModuleSettings.get(SETTINGS.PRICE_LIST));
  }

  static setPriceList(list) {
    return game.settings.set(MODULE_ID, SETTINGS.PRICE_LIST, list);
  }

  /** The GM's own articles to pick menu entries from. */
  static get stock() {
    return foundry.utils.deepClone(ModuleSettings.get(SETTINGS.STOCK));
  }

  static setStock(stock) {
    return game.settings.set(MODULE_ID, SETTINGS.STOCK, stock);
  }

  static get ledger() {
    return ModuleSettings.get(SETTINGS.LEDGER);
  }

  static addLedgerEntry(entry) {
    return game.settings.set(MODULE_ID, SETTINGS.LEDGER, [...ModuleSettings.ledger, entry].slice(-LEDGER_LIMIT));
  }
}
