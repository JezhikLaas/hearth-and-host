import { TEMPLATE_ROOT } from "../constants.mjs";
import { system } from "../integration/system.mjs";
import { Money } from "../logic/money.mjs";

/**
 * An amount of money typed as one number per coin of the running system. The real form field is a hidden
 * number input holding the amount in the smallest denomination, so saving works as for any number.
 */
export class MoneyField {
  static TEMPLATE = `${TEMPLATE_ROOT}/money.hbs`;

  /**
   * @param {object} options
   * @param {string} options.id           Unique prefix, so that focus survives a re-render.
   * @param {string} options.label        What the amount is, for screen readers.
   * @param {number|null} options.value   Amount in the smallest denomination.
   * @param {number|null} [options.placeholder]  Amount that applies while the field is empty.
   * @param {string} [options.unlimited]  Shown instead, if empty means unlimited.
   */
  static context({ id, label, value, name = "", counter = "", placeholder = null, unlimited = "" }) {
    const coins = system.denominations;
    const values = coins.map(c => c.value);
    const counts = Money.split(value, values);
    const hints = Money.split(placeholder, values);
    return {
      id, label, name, counter,
      value: value ?? "",
      coins: coins.map((coin, i) => ({ ...coin, amount: counts[i], placeholder: unlimited || hints[i] }))
    };
  }

  /**
   * Connect the coin inputs below `root`. A `change` of the hidden input is sent when the focus leaves
   * the whole group, so a form that saves on change does not redraw while gold and silver are typed.
   */
  static bind(root, { commitOnEnter = true } = {}) {
    for (const group of root.querySelectorAll("[data-money]")) MoneyField.#bindGroup(group, commitOnEnter);
  }

  static #bindGroup(group, commitOnEnter) {
    const total = group.querySelector("[data-money-total]");
    const coins = [...group.querySelectorAll("[data-coin]")];
    let committed = total.value;
    const commit = () => {
      if (total.value === committed) return;
      committed = total.value;
      total.dispatchEvent(new Event("change", { bubbles: true }));
    };
    group.addEventListener("input", () => {
      total.value = Money.join(coins.map(c => ({ raw: c.value, value: Number(c.dataset.coin) }))) ?? "";
    });
    for (const coin of coins) coin.addEventListener("change", event => event.stopPropagation());
    group.addEventListener("focusout", event => {
      if (!group.contains(event.relatedTarget)) commit();
    });
    if (commitOnEnter) {
      group.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        commit();
      });
    }
  }
}
