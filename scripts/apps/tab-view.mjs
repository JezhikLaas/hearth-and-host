import { TEMPLATE_ROOT } from "../constants.mjs";
import { Tab } from "../logic/tab.mjs";
import { system } from "../integration/system.mjs";
import { MoneyField } from "./money-field.mjs";
import { OrderService } from "../service/order-service.mjs";
import { TavernStore } from "../tavern/tavern-store.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

/** GM: who is in a house, what everyone consumed, and the bill. */
export class TabView extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["domla", "hearth"],
    window: { icon: "fa-solid fa-receipt", resizable: true },
    position: { width: 560, height: 560 },
    actions: {
      settle: TabView.#settle,
      discard: TabView.#discard,
      strike: TabView.#strike,
      expel: TabView.#expel
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_ROOT}/tab-view.hbs`, scrollable: [""] } };

  constructor(tavernId, options = {}) {
    super({ ...options, id: `hearth-tab-${tavernId}` });
    this.tavernId = tavernId;
  }

  static open(tavernId) {
    const app = foundry.applications.instances.get(`hearth-tab-${tavernId}`) ?? new TabView(tavernId);
    return app.render({ force: true });
  }

  get title() {
    const name = TavernStore.get(this.tavernId)?.name ?? "";
    return `${game.i18n.localize("HEARTH.Tab.title")}: ${name}`;
  }

  /** Line ids on screen, so nothing gets settled that the GM has not seen. */
  #seen = [];

  async _prepareContext() {
    const tavern = TavernStore.get(this.tavernId);
    if (!tavern) return { guests: [] };
    this.#seen = tavern.tab.map(l => l.id);
    return {
      guests: Tab.byGuest(tavern.tab, tavern.guests).map(g => ({
        ...g,
        sumText: system.formatMoney(g.sum),
        lines: g.lines.map(l => ({ ...l, priceText: system.formatMoney(l.qty * l.unit) }))
      })),
      owing: !!tavern.tab.length,
      totalText: system.formatMoney(Tab.total(tavern.tab))
    };
  }

  async #run(task) {
    try {
      return await task();
    } catch (error) {
      ui.notifications.warn(`HEARTH.Error.${error.code ?? "failed"}`, { localize: true });
    } finally {
      this.render();
    }
  }

  static async #settle() {
    const expected = [...this.#seen];
    const total = Tab.total(TavernStore.get(this.tavernId).tab);
    const escape = foundry.utils.escapeHTML;
    const intoTill = game.i18n.localize("HEARTH.Tab.intoTill");
    const paidInput = await foundry.applications.handlebars.renderTemplate(MoneyField.TEMPLATE,
      MoneyField.context({ id: "hearth-paid", name: "paid", label: intoTill, value: total }));
    const paid = await DialogV2.prompt({
      classes: ["domla"],
      window: { title: "HEARTH.Tab.settle" },
      content: `<p>${escape(game.i18n.format("HEARTH.Tab.settleHint", { total: system.formatMoney(total) }))}</p>
        <div class="form-group"><label>${escape(intoTill)}</label>${paidInput}</div>`,
      render: (event, dialog) => MoneyField.bind(dialog.element, { commitOnEnter: false }),
      ok: { label: "HEARTH.Tab.settle", callback: (event, button) => Number(button.form.elements.paid.value) },
      rejectClose: false
    });
    if (paid === null || paid === undefined) return;
    await this.#run(() => OrderService.settle(this.tavernId, { paid, expected }));
  }

  static async #discard() {
    const expected = [...this.#seen];
    const ok = await DialogV2.confirm({
      classes: ["domla"],
      window: { title: "HEARTH.Tab.discard" },
      content: `<p>${game.i18n.localize("HEARTH.Tab.discardConfirm")}</p>`
    });
    if (ok) await this.#run(() => OrderService.settle(this.tavernId, { discarded: true, expected }));
  }

  static async #strike(event, target) {
    target.disabled = true;
    const result = await this.#run(() => OrderService.strike(this.tavernId, target.dataset.id));
    if (result?.missing) ui.notifications.warn("HEARTH.Tab.itemMissing", { localize: true });
  }

  static async #expel(event, target) {
    target.disabled = true;
    await this.#run(() => OrderService.expel(this.tavernId, target.dataset.uuid));
  }
}
