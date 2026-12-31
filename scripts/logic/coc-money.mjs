/**
 * Pure money rules of the Call of Cthulhu 7th edition system. There are no coins: a character has
 * cash as free text, or as a value the sheet derives from Credit Rating. Amounts are in cents here.
 */

/** Formats the module can read and write; £sd and Roman money are not supported. */
export const DECIMAL_FORMATS = Object.freeze(["decimalLeft", "decimalRight", "integerLeft", "integerRight"]);

export class CocMoney {
  /**
   * Read an amount typed as text: "$1,200", "0.50", "12,50 €". Anything else in the text ("200 and a
   * watch") makes it unreadable, so that it is never overwritten.
   * @returns {number|null} Cents, or null.
   */
  static parse(text, symbol = "$") {
    let plain = String(text ?? "").trim();
    for (const sign of [symbol, "$", "£", "€"]) if (sign) plain = plain.split(sign).join("");
    plain = plain.replace(/[\s'’]/g, "");
    if (!/^\d+([.,]\d+)*$/.test(plain)) return null;
    // A last separator followed by one or two digits marks the cents, every other one groups thousands.
    const match = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(plain);
    const [, whole, cents = ""] = match;
    if (!/^(\d+|\d{1,3}([.,]\d{3})+)$/.test(whole)) return null;
    return Number(whole.replace(/[.,]/g, "")) * 100 + Number(cents.padEnd(2, "0"));
  }

  static format(amount, { format = "decimalLeft", symbol = "$" } = {}) {
    const digits = amount % 100 ? 2 : 0;
    const number = (amount / 100).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: 2 });
    return format.endsWith("Right") ? `${number} ${symbol}` : `${symbol}${number}`;
  }

  /**
   * The value the sheet derives from Credit Rating, like the system's `formattedMonetaryValue`.
   * @param {object[]} rows     `system.monetary.values`
   * @param {number} rating     Credit Rating.
   * @param {"cash"|"spending"|"assets"} kind
   * @returns {number} Cents.
   */
  static fromRating(rows, rating, kind) {
    const open = v => v === null || v === undefined;
    const row = Object.values(rows ?? {}).find(r => (open(r.min) || r.min <= rating) && (open(r.max) || r.max >= rating));
    const value = Number(row?.[`${kind}Value`]) || 0;
    const type = row?.[`${kind}Type`];
    if (type === "multiplier") return Math.round(rating * value * 100);
    return type === "value" ? Math.round(value * 100) : 0;
  }

  /** What actually leaves or enters the purse: purchases up to the spending level are free. */
  static due(net, spendingLevel) {
    return net > 0 && net <= spendingLevel ? 0 : net;
  }
}
