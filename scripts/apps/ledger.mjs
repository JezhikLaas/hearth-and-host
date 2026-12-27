import { TEMPLATE_ROOT } from "../constants.mjs";
import { DaggerheartAdapter as system } from "../integration/daggerheart-adapter.mjs";
import { ModuleSettings } from "../settings.mjs";
import { OrderService } from "../service/order-service.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

/** Who ordered what, newest first (GM). */
export class Ledger extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hearth-ledger",
    classes: ["domla", "hearth"],
    window: { title: "HEARTH.Ledger.title", icon: "fa-solid fa-book", resizable: true },
    position: { width: 760, height: 500 },
    actions: { undo: Ledger.#undo }
  };

  static PARTS = { body: { template: `${TEMPLATE_ROOT}/ledger.hbs`, scrollable: [""] } };

  async _prepareContext() {
    return {
      entries: [...ModuleSettings.ledger].reverse().map(e => ({
        ...e,
        date: new Date(e.at).toLocaleString(game.i18n.lang),
        priceText: system.formatMoney(e.price),
        // Orders from version 0.1 carry no data to undo them.
        canUndo: !!e.lines && !e.undone
      }))
    };
  }

  static async #undo(event, target) {
    const entry = ModuleSettings.ledger.find(e => e.id === target.dataset.id);
    if (!entry) return;
    const escape = foundry.utils.escapeHTML;
    const ok = await DialogV2.confirm({
      classes: ["domla"],
      window: { title: "HEARTH.Ledger.undo" },
      content: `<p>${game.i18n.format("HEARTH.Ledger.undoConfirm", {
        actor: escape(entry.actorName), item: escape(entry.itemName), price: escape(system.formatMoney(entry.price))
      })}</p>`
    });
    if (!ok) return;
    try {
      await OrderService.undo(entry.id);
    } catch (error) {
      ui.notifications.warn(`HEARTH.Error.${error.code ?? "failed"}`, { localize: true });
    }
    this.render();
  }
}
