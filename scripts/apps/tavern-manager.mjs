import { TEMPLATE_ROOT } from "../constants.mjs";
import { Regions } from "../logic/regions.mjs";
import { system } from "../integration/system.mjs";
import { Places } from "../integration/places.mjs";
import { TavernStore } from "../tavern/tavern-store.mjs";
import { TavernPresets } from "../tavern/presets.mjs";
import { QuickTavern } from "../tavern/quick-tavern.mjs";
import { OrderService } from "../service/order-service.mjs";
import { Net } from "../service/net.mjs";
import { Tab } from "../logic/tab.mjs";
import { TavernEditor } from "./tavern-editor.mjs";
import { PlayerTavern } from "./player-tavern.mjs";
import { Ledger } from "./ledger.mjs";
import { TabView } from "./tab-view.mjs";
import { PriceListApp } from "./price-list.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

/** Pages of the dialog. */
const PAGES = [
  { key: "houses", icon: "fa-beer-mug-empty" },
  { key: "characters", icon: "fa-people-group" },
  { key: "tools", icon: "fa-toolbox" }
];

/** GM overview: all taverns, their guests and tabs. */
export class TavernManager extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hearth-manager",
    classes: ["domla", "hearth"],
    window: { title: "HEARTH.Manager.title", icon: "fa-solid fa-beer-mug-empty", resizable: true },
    position: { width: 780, height: 760 },
    actions: {
      create: TavernManager.#create,
      preset: TavernManager.#preset,
      quick: TavernManager.#quick,
      edit: (event, target) => void TavernEditor.open(target.dataset.id),
      region: TavernManager.#region,
      showPage: TavernManager.#showPage,
      showRegion: TavernManager.#showRegion,
      gather: TavernManager.#gather,
      toggle: TavernManager.#toggle,
      show: TavernManager.#show,
      summon: TavernManager.#summon,
      dismiss: TavernManager.#dismiss,
      preview: (event, target) => void PlayerTavern.open(target.dataset.id),
      remove: TavernManager.#remove,
      bill: (event, target) => void TabView.open(target.dataset.id),
      ledger: () => void new Ledger().render({ force: true }),
      prices: () => void new PriceListApp().render({ force: true })
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_ROOT}/tavern-manager.hbs`, scrollable: [""] } };

  page = "houses";
  /** Region of the open tab; "" is the tab for houses without a region. */
  activeRegion = null;

  /** Id of the tavern just made up, to mark it in the list. */
  #fresh = null;

  static open() {
    return (foundry.applications.instances.get("hearth-manager") ?? new TavernManager()).render({ force: true });
  }

  async _prepareContext() {
    const houses = TavernStore.list().map(({ id, tavern }) => ({
      id, ...tavern,
      guestCount: tavern.guests.length,
      tabText: tavern.tab.length ? system.formatMoney(Tab.total(tavern.tab)) : ""
    }));
    const regions = [...new Set([...Regions.names(houses), ...Places.foreignNames()])].sort((a, b) => a.localeCompare(b));
    const hidden = Places.hidden();
    const groups = Regions.group(houses, hidden);
    const active = Regions.active(groups, this.activeRegion);
    this.activeRegion = active?.region ?? null;
    const party = system.playerCharacters().map(actor => {
      const place = Places.of(actor);
      // Keep a place that no house uses any more, so the GM can see and change it.
      const names = place && !regions.includes(place) ? [...regions, place] : regions;
      return {
        id: actor.id, name: actor.name, warning: hidden.includes(place),
        options: names.map(value => ({ value, selected: value === place }))
      };
    });
    return {
      pages: PAGES.map(p => ({ ...p, label: `HEARTH.Manager.page.${p.key}`, active: p.key === this.page })),
      onHouses: this.page === "houses",
      onCharacters: this.page === "characters",
      onTools: this.page === "tools",
      tabs: groups.map(g => ({ region: g.region, hidden: g.hidden, active: g === active })),
      active: active && { ...active, houses: active.shops.map(h => ({ ...h, fresh: h.id === this.#fresh })) },
      quick: QuickTavern.choices(),
      regions,
      shared: Places.shared,
      readyMade: TavernPresets.choices(),
      party: regions.length ? party : []
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    for (const select of this.element.querySelectorAll("select[data-place]")) {
      select.addEventListener("change", event => this.#move(event.currentTarget));
    }
  }

  async #move(select) {
    await Places.set(game.actors.get(select.dataset.place), select.value);
    OrderService.emit("tavernChanged");
    this.render();
  }

  static async #gather() {
    const region = this.element.querySelector("select[data-gather]").value;
    for (const actor of system.playerCharacters()) await Places.set(actor, region);
    OrderService.emit("tavernChanged");
    this.render();
  }

  static async #create(event, target) {
    target.disabled = true;
    this.#opened(await TavernStore.create({ name: game.i18n.localize("HEARTH.Manager.newTavern") }));
  }

  static async #preset(event, target) {
    target.disabled = true;
    this.#opened(await TavernPresets.create(this.element.querySelector("select[data-preset]").value));
  }

  /** One click: the tavern appears in the region that is open, ready to be shown. */
  static async #quick(event, target) {
    target.disabled = true;
    this.#fresh = await QuickTavern.create(target.dataset.class, this.activeRegion ?? "");
    const { name } = TavernStore.get(this.#fresh);
    ui.notifications.info(game.i18n.format("HEARTH.Quick.created", { name }));
    await this.render();
    this.element.querySelector(".hearth-fresh")?.scrollIntoView({ block: "nearest" });
  }

  #opened(id) {
    this.page = "houses";
    this.activeRegion = "";
    this.render();
    TavernEditor.open(id);
  }

  static #showPage(event, target) {
    this.page = target.dataset.page;
    this.render();
  }

  static #showRegion(event, target) {
    this.activeRegion = target.dataset.region;
    this.render();
  }

  static async #region(event, target) {
    const { region } = target.dataset;
    await Places.setHidden(region, !Places.hidden().includes(region));
    OrderService.emit("tavernChanged");
    this.render();
  }

  static async #toggle(event, target) {
    const { id } = target.dataset;
    await TavernStore.update(id, tavern => ({ ...tavern, open: !tavern.open }));
    if (!TavernStore.get(id).open) OrderService.warnUnpaid(id, "closed");
    this.render();
  }

  static #show(event, target) {
    Net.show(target.dataset.id);
    ui.notifications.info("HEARTH.Manager.shown", { localize: true });
  }

  static async #summon(event, target) {
    target.disabled = true;
    const { id } = target.dataset;
    try {
      const count = await OrderService.summon(id);
      const { name } = TavernStore.get(id);
      ui.notifications.info(game.i18n.format("HEARTH.Manager.summoned", { name, count }));
    } catch (error) {
      ui.notifications.warn(`HEARTH.Error.${error.code ?? "failed"}`, { localize: true });
    }
    this.render();
  }

  static async #dismiss(event, target) {
    target.disabled = true;
    try {
      await OrderService.dismiss(target.dataset.id);
    } catch (error) {
      ui.notifications.warn(`HEARTH.Error.${error.code ?? "failed"}`, { localize: true });
    }
    this.render();
  }

  static async #remove(event, target) {
    const { id } = target.dataset;
    const name = foundry.utils.escapeHTML(TavernStore.get(id).name);
    const ok = await DialogV2.confirm({
      classes: ["domla"],
      window: { title: "HEARTH.Manager.delete" },
      content: `<p>${game.i18n.format("HEARTH.Manager.deleteConfirm", { name })}</p>`
    });
    if (!ok) return;
    await TavernStore.delete(id);
    this.render();
  }
}
