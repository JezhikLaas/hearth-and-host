import { CATEGORIES, MAX_QTY, TEMPLATE_ROOT } from "../constants.mjs";
import { Order } from "../logic/order.mjs";
import { Regions } from "../logic/regions.mjs";
import { system } from "../integration/system.mjs";
import { Net } from "../service/net.mjs";
import { ImageZoom } from "./image-zoom.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

const ICONS = { drink: "fa-beer-mug-empty", food: "fa-bowl-food", goods: "fa-sack", room: "fa-bed" };

/** The tavern as guests see it. Gets its data from the GM client, or reads the world itself if none is there. */
export class PlayerTavern extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hearth-tavern",
    classes: ["domla", "hearth", "hearth-tavern"],
    window: { title: "HEARTH.Tavern.title", icon: "fa-solid fa-beer-mug-empty", resizable: true },
    position: { width: 780, height: 820 },
    actions: {
      enter: PlayerTavern.#enter,
      step: PlayerTavern.#step,
      leave: PlayerTavern.#leave,
      back: PlayerTavern.#back,
      section: PlayerTavern.#section,
      order: PlayerTavern.#order,
      pass: PlayerTavern.#pass
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_ROOT}/player-tavern.hbs`, scrollable: [""] } };

  tavernId = null;
  actorUuid = null;
  category = CATEGORIES[0];
  #view = null;
  /** Chosen quantities by menu entry id. */
  #basket = new Map();
  /** Set when opened without a house: go straight to the one the character is in. */
  #findOwn = false;

  static open(tavernId = null, actorUuid = null) {
    const app = foundry.applications.instances.get("hearth-tavern") ?? new PlayerTavern();
    if (tavernId && app.tavernId !== tavernId) {
      app.tavernId = tavernId;
      app.#basket.clear();
    }
    if (actorUuid && app.actorUuid !== actorUuid) {
      app.actorUuid = actorUuid;
      app.#basket.clear();
    }
    app.#findOwn = !tavernId;
    return app.render({ force: true });
  }

  #myCharacters() {
    const own = system.playerCharacters().filter(a => a.isOwner);
    const assigned = game.user.character;
    return assigned ? [assigned, ...own.filter(a => a !== assigned)] : own;
  }

  async _prepareContext() {
    const characters = this.#myCharacters();
    const offline = !game.users.activeGM;
    if (!characters.some(a => a.uuid === this.actorUuid)) this.actorUuid = characters[0]?.uuid ?? null;
    const options = characters.map(a => ({ uuid: a.uuid, name: a.name, selected: a.uuid === this.actorUuid }));
    const findOwn = this.#findOwn;
    this.#findOwn = false;
    try {
      let houses = null;
      if (!this.tavernId) {
        houses = await Net.request("openHouses", { actorUuid: this.actorUuid });
        if (findOwn) this.tavernId = houses.find(h => h.here)?.id ?? null;
      }
      if (!this.tavernId) {
        const groups = Regions.group(houses).map(g => ({ region: g.region, houses: g.shops }));
        return { offline, groups, characters: options, choose: options.length > 1 };
      }
      this.#view = await Net.request("view", { tavernId: this.tavernId, actorUuid: this.actorUuid });
    } catch (error) {
      return { error: `HEARTH.Error.${error.code ?? "failed"}`, canBack: !!this.tavernId };
    }
    const view = this.#view;
    const { tavern } = view;
    if (!view.inside) {
      // A closed door stays shut for players.
      const locked = !tavern.open && !game.user.isGM;
      return {
        offline, front: true, closed: !tavern.open, tavern, characters: options, choose: options.length > 1,
        canEnter: !locked && !offline && !!this.actorUuid,
        noCharacter: !this.actorUuid
      };
    }
    const sections = CATEGORIES.filter(key => view.menu.some(e => e.category === key));
    if (!sections.includes(this.category)) this.category = sections[0];
    // Forget what is no longer on offer.
    for (const id of this.#basket.keys()) {
      if (!view.menu.some(e => e.id === id && !e.reason)) this.#basket.delete(id);
    }
    const total = this.#total();
    return {
      offline,
      view,
      tavern,
      people: [tavern.owner, ...tavern.staff].filter(p => p?.name),
      banner: tavern.open ? tavern.images.interior || tavern.images.exterior : tavern.images.exterior,
      levelLabel: view.level ? `HEARTH.Level.${view.level}` : null,
      notServed: view.welcome === false,
      characters: options,
      sections: sections.map(key => ({ key, label: `HEARTH.Category.${key}`, active: key === this.category })),
      rows: view.menu.filter(e => e.category === this.category).map(e => ({
        ...e,
        icon: ICONS[e.category],
        count: this.#basket.get(e.id) ?? 0,
        room: e.category === "room",
        limited: e.left !== null,
        max: e.category === "room" || e.left === null ? MAX_QTY : Math.min(e.left, MAX_QTY),
        disabled: !!e.reason,
        reasonText: e.reason ? game.i18n.localize(`HEARTH.Error.${e.reason}`) : ""
      })),
      empty: !this.#basket.size,
      basketText: this.#label(),
      totalText: system.formatMoney(total)
    };
  }

  #lines() {
    return [...this.#basket].map(([id, qty]) => ({ id, qty }));
  }

  /** The basket in words; for rooms the quantity counts nights. */
  #label() {
    return Order.label(this.#lines().map(({ id, qty }) => {
      const { name, category } = this.#view.menu.find(e => e.id === id);
      return category === "room"
        ? { qty: 1, name: game.i18n.format("HEARTH.Room.nights", { name, nights: qty }) }
        : { qty, name };
    }));
  }

  /** The basket for one guest. */
  #total() {
    return Order.total(this.#lines().map(l => ({ qty: l.qty, unit: this.#view.menu.find(e => e.id === l.id).price })));
  }

  _onRender(context, options) {
    super._onRender(context, options);
    if (options.isFirstRender) ImageZoom.bind(this.element);
    this.element.querySelector("select[data-actor]")?.addEventListener("change", event => {
      this.actorUuid = event.currentTarget.value;
      this.#basket.clear();
      this.render();
    });
    for (const input of this.element.querySelectorAll("input[data-entry]")) {
      input.addEventListener("change", event => {
        const { entry } = event.currentTarget.dataset;
        const qty = Math.min(Math.floor(Number(event.currentTarget.value)), MAX_QTY);
        if (qty > 0) this.#basket.set(entry, qty);
        else this.#basket.delete(entry);
        this.render();
      });
    }
  }

  static #enter(event, target) {
    this.tavernId = target.dataset.id;
    this.#basket.clear();
    this.render();
  }

  /** Walk in. */
  static async #step() {
    await this.#send("enter", { tavernId: this.tavernId, actorUuid: this.actorUuid });
    this.render();
  }

  static async #leave() {
    const left = await this.#send("leave", { tavernId: this.tavernId, actorUuid: this.actorUuid });
    if (left) {
      this.tavernId = null;
      this.#basket.clear();
    }
    this.render();
  }

  static #back() {
    this.tavernId = null;
    this.render();
  }

  /** Nothing for now: the character stays, and the window can be opened again. */
  static #pass() {
    this.#basket.clear();
    this.close();
  }

  static #section(event, target) {
    this.category = target.dataset.section;
    this.render();
  }

  static async #order() {
    const lines = this.#lines();
    if (!lines.length) return;
    const total = this.#total();
    const escape = foundry.utils.escapeHTML;
    const ok = await DialogV2.confirm({
      classes: ["domla"],
      window: { title: "HEARTH.Tavern.order" },
      content: `<p><strong>${escape(this.#label())}</strong><br>${escape(system.formatMoney(total))}</p>`
    });
    if (!ok) return;
    const sent = await this.#send("order", { tavernId: this.tavernId, actorUuid: this.actorUuid, lines, quoted: total });
    if (sent) this.#basket.clear();
    this.render();
  }

  async #send(action, data) {
    try {
      const result = await Net.request(action, data);
      if (result?.status === "served") ui.notifications.info("HEARTH.Tavern.done", { localize: true });
      return true;
    } catch (error) {
      ui.notifications.warn(`HEARTH.Error.${error.code ?? "failed"}`, { localize: true });
      return false;
    }
  }
}
