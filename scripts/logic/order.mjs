import { MAX_QTY } from "../constants.mjs";

/** Pure order rules. An order is a list of `{id, qty}` picked from the menu. */
export class Order {
  /** @returns {{id: string, qty: number}[]|null} The merged selection, or null if it is malformed. */
  static selection(lines) {
    if (!Array.isArray(lines)) return null;
    const merged = new Map();
    for (const line of lines) {
      if (typeof line?.id !== "string" || !Number.isInteger(line.qty) || line.qty < 1) return null;
      const qty = (merged.get(line.id) ?? 0) + line.qty;
      if (qty > MAX_QTY) return null;
      merged.set(line.id, qty);
    }
    return [...merged].map(([id, qty]) => ({ id, qty }));
  }

  /** @param {{qty: number, unit: number}[]} lines */
  static total(lines) {
    return lines.reduce((sum, l) => sum + l.qty * l.unit, 0);
  }

  /** "2× Ale, Stew" */
  static label(lines) {
    return lines.map(l => (l.qty > 1 ? `${l.qty}× ${l.name}` : l.name)).join(", ");
  }
}
