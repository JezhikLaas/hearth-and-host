import { TEMPLATE_ROOT } from "../constants.mjs";
import { DaggerheartAdapter as system } from "../integration/daggerheart-adapter.mjs";
import { ModuleSettings } from "../settings.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Settled and discarded tabs, newest first (GM). */
export class Ledger extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hearth-ledger",
    classes: ["domla", "hearth"],
    window: { title: "HEARTH.Ledger.title", icon: "fa-solid fa-book", resizable: true },
    position: { width: 760, height: 500 }
  };

  static PARTS = { body: { template: `${TEMPLATE_ROOT}/ledger.hbs`, scrollable: [""] } };

  async _prepareContext() {
    return {
      entries: [...ModuleSettings.ledger].reverse().map(e => ({
        ...e,
        date: new Date(e.at).toLocaleString(game.i18n.lang),
        buyer: e.paid === undefined ? e.actorName : "",
        priceText: system.formatMoney(e.price),
        // Entries from earlier versions were paid when ordered.
        paidText: e.paid === undefined || e.paid === e.price ? "" : system.formatMoney(e.paid)
      }))
    };
  }
}
