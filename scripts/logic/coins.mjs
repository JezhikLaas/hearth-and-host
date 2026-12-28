/** Pure coin arithmetic for a purse of D&D coins. Amounts are in copper pieces. */
export const COIN_VALUES = Object.freeze({ cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 });

/** Coins used to hand out money: electrum and platinum are never created. */
const CHANGE = Object.freeze(["gp", "sp", "cp"]);

export class Coins {
  static total(purse) {
    return Object.entries(COIN_VALUES).reduce((sum, [coin, value]) => sum + (purse?.[coin] ?? 0) * value, 0);
  }

  /** @returns {object} A new purse with `amount` added as gold, silver and copper. */
  static add(purse, amount) {
    const next = Coins.#copy(purse);
    let rest = amount;
    for (const coin of CHANGE) {
      const count = Math.floor(rest / COIN_VALUES[coin]);
      next[coin] += count;
      rest -= count * COIN_VALUES[coin];
    }
    return next;
  }

  /**
   * Pay from the smallest coins upwards; if a larger coin has to be broken, the change comes back.
   * @returns {object} A new purse. Throws if there is not enough money.
   */
  static remove(purse, amount) {
    if (amount > Coins.total(purse)) throw new RangeError("Not enough money.");
    const next = Coins.#copy(purse);
    let rest = amount;
    const coins = Object.keys(COIN_VALUES);
    for (const coin of coins) {
      const count = Math.min(next[coin], Math.floor(rest / COIN_VALUES[coin]));
      next[coin] -= count;
      rest -= count * COIN_VALUES[coin];
    }
    if (!rest) return next;
    const broken = coins.find(coin => next[coin] > 0 && COIN_VALUES[coin] > rest);
    next[broken]--;
    return Coins.add(next, COIN_VALUES[broken] - rest);
  }

  /** @returns {object} The purse holding `total` afterwards, touching as few coins as possible. */
  static withTotal(purse, total) {
    const difference = total - Coins.total(purse);
    return difference >= 0 ? Coins.add(purse, difference) : Coins.remove(purse, -difference);
  }

  static #copy(purse) {
    return Object.fromEntries(Object.keys(COIN_VALUES).map(coin => [coin, purse?.[coin] ?? 0]));
  }
}
