import { CATEGORIES } from "../constants.mjs";
import { CATALOG, Stock } from "../logic/catalog.mjs";
import { PriceList } from "../logic/price-list.mjs";
import { system } from "../integration/system.mjs";
import { ModuleSettings } from "../settings.mjs";

const { DialogV2 } = foundry.applications.api;

/** Dialog to tick articles for a menu: the GM's own stock first, then what the module ships. */
export class CatalogPicker {
  static #shipped() {
    return (system.catalog ?? CATALOG).map(({ category, key, coins }) => {
      const [house, ware] = key.includes(".") ? key.split(".") : ["catalog", key];
      const path = house === "catalog" ? `${system.textRoot}.Catalog.${ware}` : `${system.textRoot}.Preset.${house}.menu.${ware}`;
      return { category, name: game.i18n.localize(path), price: system.presetPrice(house, ware, coins) };
    });
  }

  /**
   * @param {object[]} menu  Entries already on the menu; they cannot be ticked again.
   * @returns {Promise<object[]>} The chosen articles, without ids.
   */
  static async pick(menu) {
    const stock = ModuleSettings.stock;
    const own = new Set(stock.map(Stock.key));
    const articles = [...stock, ...CatalogPicker.#shipped().filter(a => !own.has(Stock.key(a)))];
    const taken = new Set(menu.map(Stock.key));
    const list = ModuleSettings.priceList;
    const t = key => game.i18n.localize(key);
    const escape = foundry.utils.escapeHTML;
    const row = (article, index) => {
      const price = PriceList.base(list, article);
      const used = taken.has(Stock.key(article));
      return `<label class="hearth-article${used ? " hearth-taken" : ""}">`
        + `<input type="checkbox" name="article" value="${index}"${used ? " disabled" : ""}>`
        + `<span>${own.has(Stock.key(article)) ? '<i class="fa-solid fa-bookmark"></i> ' : ""}${escape(article.name)}</span>`
        + `<small>${escape(price === null ? t("HEARTH.noPrice") : system.formatMoney(price))}</small></label>`;
    };
    const content = `<div class="hearth-catalog">${CATEGORIES.map(category => {
      const rows = articles.map((a, i) => (a.category === category ? row(a, i) : "")).join("");
      return rows && `<fieldset><legend>${escape(t(`HEARTH.Category.${category}`))}</legend>${rows}</fieldset>`;
    }).join("")}</div>`;
    const ticked = button => [...button.form.querySelectorAll('input[name="article"]:checked')]
      .map(input => articles[Number(input.value)]);
    const result = await DialogV2.wait({
      classes: ["domla", "hearth"],
      window: { title: "HEARTH.Catalog.title", resizable: true },
      position: { width: 560 },
      content,
      buttons: [
        { action: "add", label: "HEARTH.Catalog.add", icon: "fa-solid fa-plus", default: true,
          callback: (event, button) => ({ add: ticked(button) }) },
        ...(stock.length ? [{ action: "forget", label: "HEARTH.Catalog.forget", icon: "fa-solid fa-trash",
          callback: (event, button) => ({ forget: ticked(button) }) }] : [])
      ],
      rejectClose: false
    });
    if (result?.forget?.length) {
      await ModuleSettings.setStock(Stock.remove(ModuleSettings.stock, result.forget.map(Stock.key)));
    }
    return result?.add ?? [];
  }
}
