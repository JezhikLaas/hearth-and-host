/** Pure restock rules: the menu and the till go back to their base values every few days. */
export class Restock {
  /** Refill entries that have a restock quantity (never removes any) and reset the till. Mutates `tavern`. */
  static apply(tavern) {
    for (const entry of tavern.menu) {
      // The quantity of a room is its capacity, not a supply.
      if (entry.category !== "room" && entry.restock !== null && entry.qty !== null) {
        entry.qty = Math.max(entry.qty, entry.restock);
      }
    }
    if (tavern.cashBase !== null) tavern.cash = tavern.cashBase;
  }

  /**
   * Apply a due restock. The first call, or a clock turned back, only starts the count.
   * @returns {boolean} Whether `tavern` was changed.
   */
  static tick(tavern, now, secondsPerDay) {
    if (!tavern.restockDays) return false;
    const interval = tavern.restockDays * secondsPerDay;
    if (tavern.lastRestock === null || now < tavern.lastRestock) {
      tavern.lastRestock = now;
      return true;
    }
    const periods = Math.floor((now - tavern.lastRestock) / interval);
    if (periods < 1) return false;
    Restock.apply(tavern);
    tavern.lastRestock += periods * interval;
    return true;
  }
}
