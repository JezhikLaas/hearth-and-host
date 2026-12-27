/**
 * Pure rules for ordering together.
 * - round: everyone gets the order, the orderer pays;
 * - each:  everyone gets the order and pays for it;
 * - shared: the order is served once (to the orderer) and the bill is split.
 */
export const TABLE_MODES = Object.freeze(["round", "each", "shared"]);

export class Table {
  /**
   * @returns {{mode: string, companions: string[]}|null} Who sits at the table, or null if malformed.
   *   Without companions the mode is empty.
   */
  static selection(companions = [], mode = "", self = "") {
    if (!Array.isArray(companions) || companions.some(c => typeof c !== "string")) return null;
    const others = [...new Set(companions)].filter(uuid => uuid && uuid !== self);
    if (!others.length) return { mode: "", companions: [] };
    return TABLE_MODES.includes(mode) ? { mode, companions: others } : null;
  }

  /** How often the order is served. */
  static servings(mode, heads) {
    return mode === "round" || mode === "each" ? heads : 1;
  }

  /** How many pay. */
  static payers(mode, heads) {
    return mode === "each" || mode === "shared" ? heads : 1;
  }

  /** Split an integer total as evenly as possible; the first pay the coins left over. */
  static shares(total, count) {
    const base = Math.floor(total / count);
    const rest = total - base * count;
    return Array.from({ length: count }, (_, i) => base + (i < rest ? 1 : 0));
  }
}
