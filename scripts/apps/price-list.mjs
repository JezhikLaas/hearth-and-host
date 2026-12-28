import { CATEGORIES, TEMPLATE_ROOT } from "../constants.mjs";
import { PriceList } from "../logic/price-list.mjs";
import { system } from "../integration/system.mjs";
import { MoneyField } from "./money-field.mjs";
import { ModuleSettings } from "../settings.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

/** The world price list for menus (GM). */
export class PriceListApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hearth-prices",
    classes: ["domla", "hearth", "hearth-prices"],
    tag: "form",
    window: { title: "HEARTH.Prices.title", icon: "fa-solid fa-coins", resizable: true },
    position: { width: 640, height: 600 },
    form: { handler: PriceListApp.#save, submitOnChange: true, closeOnSubmit: false },
    actions: { remove: PriceListApp.#remove, add: PriceListApp.#add }
  };

  static PARTS = {
    search: { template: `${TEMPLATE_ROOT}/price-list-search.hbs` },
    body: { template: `${TEMPLATE_ROOT}/price-list.hbs`, templates: [MoneyField.TEMPLATE], scrollable: [""] }
  };

  /** The entries in the order shown, so form indices stay valid. */
  #rows = [];
  /** The save that is running, if any. */
  #saving = null;

  /** The search field is drawn once, so saving a price never interrupts typing. */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options);
    if (!options.isFirstRender) options.parts = options.parts.filter(part => part === "body");
  }

  async _prepareContext() {
    this.#rows = ModuleSettings.priceList.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    return {
      rows: this.#rows.map((e, index) => ({
        ...e, index, typeLabel: `HEARTH.Category.${e.category}`, priceText: system.formatMoney(e.price),
        priceField: MoneyField.context({ id: `hearth-prices-${index}`, name: `price.${index}`, label: e.name, value: e.price })
      }))
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    if (options.isFirstRender) {
      this.#listenSearch();
      // A click must not end the typing before it has arrived: saving would redraw the button under the mouse.
      this.element.addEventListener("mousedown", event => {
        if (event.target.closest(".hearth-body button[data-action]")) event.preventDefault();
      });
    }
    this.#filter();
    MoneyField.bind(this.element);
  }

  /** Save what is being typed, while the fields still match what is stored. */
  async #commit() {
    const active = document.activeElement;
    if (this.element.contains(active)) active.blur();
    await this.#saving?.catch(() => {});
  }

  get #search() {
    return this.element.querySelector("[data-search]");
  }

  #listenSearch() {
    const search = this.#search;
    search.addEventListener("input", () => {
      this.#filter();
      this.element.querySelector(".hearth-body").scrollTop = 0;
    });
    // The field is not part of the form: neither leaving it nor Enter may save the list.
    search.addEventListener("change", event => event.stopPropagation());
    search.addEventListener("keydown", event => {
      if (event.key === "Enter") event.preventDefault();
      if (event.key !== "Escape" || !search.value) return;
      // The first Escape clears the search, the next one closes the window as usual.
      event.preventDefault();
      event.stopPropagation();
      search.value = "";
      this.#filter();
    });
  }

  /** Hide the rows that do not match. All rows stay in the form, so their indices stay valid. */
  #filter() {
    const query = this.#search.value;
    const rows = [...this.element.querySelectorAll("[data-row]")];
    for (const row of rows) row.hidden = !PriceList.matches(row.dataset.row, query);
    const shown = rows.filter(row => !row.hidden).length;
    this.element.querySelector("[data-no-match]").hidden = !rows.length || shown > 0;
    this.element.querySelector("[data-count]").textContent = game.i18n.format("HEARTH.Prices.count", { shown, total: rows.length });
  }

  static #save(event, form, formData) {
    return (this.#saving = PriceListApp.#write.call(this, formData));
  }

  static async #write(formData) {
    let list = ModuleSettings.priceList;
    for (const [key, value] of Object.entries(formData.object)) {
      const row = this.#rows[Number(key.split(".")[1])];
      // An emptied or invalid field keeps the old price; removing has its own button.
      if (row && Number.isInteger(value) && value > 0) list = PriceList.set(list, row, value);
    }
    await ModuleSettings.setPriceList(list);
    this.render();
  }

  static async #add() {
    await this.#commit();
    const escape = foundry.utils.escapeHTML;
    const options = CATEGORIES.map(c => `<option value="${c}">${escape(game.i18n.localize(`HEARTH.Category.${c}`))}</option>`);
    const field = (label, input) => `<div class="form-group"><label>${escape(game.i18n.localize(label))}</label>${input}</div>`;
    const priceInput = await foundry.applications.handlebars.renderTemplate(MoneyField.TEMPLATE, MoneyField.context({
      id: "hearth-new-price", name: "price", label: game.i18n.localize("HEARTH.Editor.price"), value: null
    }));
    const entry = await DialogV2.prompt({
      classes: ["domla"],
      window: { title: "HEARTH.Prices.add" },
      content: field("HEARTH.Editor.name", `<input type="text" name="name" autofocus>`)
        + field("HEARTH.Editor.category", `<select name="category">${options.join("")}</select>`)
        + field("HEARTH.Editor.price", priceInput),
      render: (event, dialog) => MoneyField.bind(dialog.element, { commitOnEnter: false }),
      ok: {
        callback: (event, button) => ({
          name: button.form.elements.name.value.trim(),
          category: button.form.elements.category.value,
          price: button.form.elements.price.valueAsNumber
        })
      },
      rejectClose: false
    });
    if (!entry?.name || !Number.isInteger(entry.price) || entry.price <= 0) return;
    await ModuleSettings.setPriceList(PriceList.set(ModuleSettings.priceList, entry, entry.price));
    // The new entry must not be hidden by a search for something else.
    this.#search.value = "";
    this.render();
  }

  static async #remove(event, target) {
    const row = this.#rows[Number(target.dataset.index)];
    await this.#commit();
    await ModuleSettings.setPriceList(PriceList.set(ModuleSettings.priceList, row, null));
    this.render();
  }
}
