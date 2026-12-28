/**
 * Pure conversion between one amount in the smallest denomination and one number per coin.
 * A denomination is `{value}` with its worth in the smallest one.
 */
export class Money {
  /**
   * Counts per denomination, highest first. Coins that are not needed stay empty, and so does
   * everything without an amount. Zero is shown on the smallest coin.
   * @returns {(number|string)[]} In the order of `values`, which must be sorted descending.
   */
  static split(total, values) {
    if (!Number.isInteger(total) || total < 0) return values.map(() => "");
    if (!total) return values.map((_, i) => (i === values.length - 1 ? 0 : ""));
    let rest = total;
    return values.map(value => {
      const count = Math.floor(rest / value);
      rest -= count * value;
      return count || "";
    });
  }

  /**
   * @param {{raw: string, value: number}[]} fields  What was typed per coin.
   * @returns {number|null} The amount, or null if every field is empty.
   */
  static join(fields) {
    if (fields.every(f => String(f.raw).trim() === "")) return null;
    return fields.reduce((sum, f) => sum + Math.max(0, Math.floor(Number(f.raw) || 0)) * f.value, 0);
  }
}
