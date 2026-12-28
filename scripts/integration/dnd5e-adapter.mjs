import { Coins, COIN_VALUES } from "../logic/coins.mjs";
import { unitPrice } from "../logic/dnd5e-price.mjs";
import { BaseAdapter } from "./base-adapter.mjs";
import { DND5E_PRICES } from "./dnd5e-prices.mjs";

/** The only place that knows about D&D 5e. Money is the system's own coins, counted in copper. */
export class Dnd5eAdapter extends BaseAdapter {
  static id = "dnd5e";

  static itemTypes = Object.freeze(["weapon", "equipment", "consumable", "tool", "loot", "container"]);

  static unavailableError = "";

  static get available() {
    return true;
  }

  /** Electrum and platinum are rarely used for prices; platinum amounts are typed as gold. */
  static get denominations() {
    return ["gp", "sp", "cp"].map(key => ({
      key,
      label: game.i18n.localize(CONFIG.DND5E.currencies[key].abbreviation),
      name: game.i18n.localize(CONFIG.DND5E.currencies[key].label),
      value: COIN_VALUES[key]
    }));
  }

  static formatMoney(value) {
    const parts = [];
    let rest = value;
    for (const coin of ["gp", "sp", "cp"]) {
      const count = Math.floor(rest / COIN_VALUES[coin]);
      rest -= count * COIN_VALUES[coin];
      if (count || (coin === "gp" && !value)) {
        parts.push(`${count} ${game.i18n.localize(CONFIG.DND5E.currencies[coin].abbreviation)}`);
      }
    }
    return parts.join(" ");
  }

  static wealth(actor) {
    return Coins.total(actor.system.currency);
  }

  static itemPrice(item) {
    return unitPrice(item);
  }

  static presetPrice(house, ware) {
    return DND5E_PRICES[house][ware];
  }

  /** A Daggerheart coin of a till is worth a silver piece. */
  static presetCash(coins) {
    return coins * COIN_VALUES.sp;
  }

  static prepareCopy(data) {
    super.prepareCopy(data);
    delete data.system.container;
    if ("attuned" in data.system) data.system.attuned = false;
    return data;
  }
}
