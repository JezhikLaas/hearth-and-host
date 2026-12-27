import { LEVELS } from "../constants.mjs";

/** Pure attitude rules. */
export class Attitude {
  /**
   * @param {string} list  Comma separated bar labels, e.g. "Sympathie, Sympathy".
   * @returns {string[]} Lower-cased labels.
   */
  static labels(list) {
    return String(list ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  }

  /**
   * Positive share minus negative share, in -1..1.
   * @param {{label: string, value: number, steps: number}[]} bars  Labels already localized.
   * @returns {number|null}  Null if no bar matches either list.
   */
  static score(bars, positive, negative) {
    const share = wanted => {
      const hits = (bars ?? []).filter(b => b.steps > 0 && wanted.includes(String(b.label).trim().toLowerCase()));
      return hits.length ? hits.reduce((sum, b) => sum + b.value / b.steps, 0) / hits.length : null;
    };
    const plus = share(positive);
    const minus = share(negative);
    if (plus === null && minus === null) return null;
    return (plus ?? 0) - (minus ?? 0);
  }

  static levelFromScore(score) {
    if (score === null || score === undefined) return null;
    // Rounding guards against 0.6 - 0.8 style floating point noise at the thresholds.
    const s = Math.round(score * 1000) / 1000;
    if (s <= -0.6) return "hostile";
    if (s <= -0.2) return "distrustful";
    if (s < 0.2) return "neutral";
    if (s < 0.6) return "friendly";
    return "allied";
  }

  /**
   * Personal beats group; within each, a value set in the shop beats the tracker.
   * @returns {string} One of LEVELS.
   */
  static resolve({ manualPersonal, trackerPersonal, manualGroup, trackerGroup } = {}) {
    return [manualPersonal, trackerPersonal, manualGroup, trackerGroup].find(v => LEVELS.includes(v)) ?? "neutral";
  }
}
