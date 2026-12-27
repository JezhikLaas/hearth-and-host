import { DEFAULT_FACTORS, LEVELS } from "../constants.mjs";

/** Pure price rules. All money values are integers in the smallest denomination. */
export class Pricing {
  /** @returns {number} Percent of the base price a guest of this level pays. */
  static factor(factors, level) {
    const key = LEVELS.includes(level) ? level : "neutral";
    const value = Number(factors?.[key]);
    return Number.isFinite(value) && value >= 1 ? value : DEFAULT_FACTORS[key];
  }

  /** @returns {number|null} What the guest pays, or null without a base price. */
  static price(base, factors, level) {
    if (!Pricing.isPrice(base)) return null;
    return Math.ceil((base * Pricing.factor(factors, level)) / 100);
  }

  /** Whether a guest of `level` is served in a house that serves from `serveFrom` upwards. */
  static welcome(level, serveFrom) {
    return !LEVELS.includes(serveFrom) || LEVELS.indexOf(level) >= LEVELS.indexOf(serveFrom);
  }

  static isPrice(value) {
    return Number.isInteger(value) && value > 0;
  }
}
