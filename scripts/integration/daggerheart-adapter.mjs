import { UPSTREAM } from "../constants.mjs";
import { BaseAdapter } from "./base-adapter.mjs";

/** The only place that knows about Daggerheart and DH-Currency. */
export class DaggerheartAdapter extends BaseAdapter {
  static id = UPSTREAM.SYSTEM_ID;

  static itemTypes = Object.freeze(["weapon", "armor", "consumable", "loot"]);

  static unavailableError = "HEARTH.Error.noCurrencyModule";

  static get currency() {
    return game.modules.get(UPSTREAM.CURRENCY_ID)?.api;
  }

  static get available() {
    return !!DaggerheartAdapter.currency;
  }

  /** The world's own coins, as set up in Campaign Currency. */
  static get denominations() {
    return DaggerheartAdapter.currency.currency.sorted.map(d => ({
      key: d.id,
      label: game.i18n.localize(d.abbreviation || d.label),
      name: game.i18n.localize(d.label),
      value: d.factor
    }));
  }

  static formatMoney(value) {
    return DaggerheartAdapter.currency.format(value);
  }

  static wealth(actor) {
    return actor.system.gold.coins;
  }
}
