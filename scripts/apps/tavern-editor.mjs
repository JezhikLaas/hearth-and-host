import { CATEGORIES, LEVELS, TEMPLATE_ROOT } from "../constants.mjs";
import { Person } from "../logic/person.mjs";
import { PriceList } from "../logic/price-list.mjs";
import { Regions } from "../logic/regions.mjs";
import { TavernModel } from "../logic/tavern-model.mjs";
import { Hours } from "../logic/hours.mjs";
import { Restock } from "../logic/restock.mjs";
import { Rooms } from "../logic/rooms.mjs";
import { TavernClock } from "../tavern/tavern-clock.mjs";
import { WorldClock } from "../tavern/world-clock.mjs";
import { CampaignBuilderBridge } from "../integration/campaign-builder-bridge.mjs";
import { system } from "../integration/system.mjs";
import { MoneyField } from "./money-field.mjs";
import { Places } from "../integration/places.mjs";
import { TrackerBridge } from "../integration/tracker-bridge.mjs";
import { TavernStore } from "../tavern/tavern-store.mjs";
import { ModuleSettings } from "../settings.mjs";
import { OrderService } from "../service/order-service.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const PAGES = [
  { key: "identity", icon: "fa-beer-mug-empty" },
  { key: "staff", icon: "fa-users" },
  { key: "menu", icon: "fa-utensils" },
  { key: "business", icon: "fa-coins" },
  { key: "attitude", icon: "fa-handshake" }
];

/** Edit one tavern. Every change is saved at once, like on a Foundry sheet. */
export class TavernEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["domla", "hearth", "hearth-editor"],
    tag: "form",
    window: { icon: "fa-solid fa-pen", resizable: true },
    position: { width: 720, height: 800 },
    form: { handler: TavernEditor.#save, submitOnChange: true, closeOnSubmit: false },
    actions: {
      showPage: TavernEditor.#onShowPage,
      addStaff: TavernEditor.#addStaff,
      removeStaff: TavernEditor.#removeStaff,
      addEntry: TavernEditor.#addEntry,
      removeEntry: TavernEditor.#removeEntry,
      restock: TavernEditor.#restock,
      freeRoom: TavernEditor.#freeRoom
    }
  };

  static PARTS = {
    nav: { template: `${TEMPLATE_ROOT}/tavern-editor-nav.hbs` },
    body: {
      template: `${TEMPLATE_ROOT}/tavern-editor.hbs`,
      templates: [`${TEMPLATE_ROOT}/person.hbs`, MoneyField.TEMPLATE],
      scrollable: [""]
    }
  };

  page = "identity";

  constructor(tavernId, options = {}) {
    super({ ...options, id: `hearth-editor-${tavernId}` });
    this.tavernId = tavernId;
  }

  static open(tavernId) {
    const app = foundry.applications.instances.get(`hearth-editor-${tavernId}`) ?? new TavernEditor(tavernId);
    return app.render({ force: true });
  }

  get title() {
    return TavernStore.get(this.tavernId)?.name ?? "";
  }

  /** The navigation is drawn once, so saving on blur never redraws the button under the mouse. */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options);
    if (!options.isFirstRender) options.parts = options.parts.filter(part => part === "body");
  }

  async _prepareContext() {
    const tavern = TavernStore.get(this.tavernId);
    const list = ModuleSettings.priceList;
    const hasBuilder = CampaignBuilderBridge.available;
    const builderNpcs = await CampaignBuilderBridge.npcs();
    const person = async (data, prefix) => {
      const live = await CampaignBuilderBridge.read(data.ref);
      const choices = builderNpcs.map(n => ({ ...n, selected: n.uuid === data.ref }));
      // A link that cannot be listed right now stays selected, so saving does not drop it.
      if (data.ref && !choices.some(c => c.selected)) {
        choices.unshift({ uuid: data.ref, label: data.refName || data.ref, selected: true });
      }
      const fallback = Person.shown({ ...data, name: "", img: "" }, live);
      return {
        ...data, prefix, choices,
        linkable: hasBuilder || !!data.ref,
        missing: !!data.ref && !live,
        namePlaceholder: fallback.name,
        preview: data.img || fallback.img
      };
    };
    const npcs = await TrackerBridge.npcs();
    const auto = game.i18n.localize("HEARTH.Editor.automatic");
    const everyone = game.i18n.localize("HEARTH.Editor.everyone");
    const levels = (selected, emptyLabel) => [
      ...(emptyLabel ? [{ value: "", label: emptyLabel, selected: !selected }] : []),
      ...LEVELS.map(value => ({ value, label: game.i18n.localize(`HEARTH.Level.${value}`), selected: value === selected }))
    ];
    return {
      tavern,
      money: Object.fromEntries(["cash", "cashBase"].map(key => [key, MoneyField.context({
        id: `${this.id}-${key}`, name: key, label: game.i18n.localize(`HEARTH.Editor.${key}`),
        value: tavern[key], unlimited: "—"
      })])),
      pages: PAGES.map(p => ({ ...p, label: `HEARTH.Editor.page.${p.key}`, active: p.key === this.page })),
      hide: Object.fromEntries(PAGES.map(p => [p.key, p.key !== this.page])),
      listId: `${this.id}-regions`,
      regions: [...new Set([...Regions.names(TavernStore.list().map(t => t.tavern)), ...Places.foreignNames()])],
      owner: await person(tavern.owner, "owner"),
      staff: await Promise.all(tavern.staff.map((p, i) => person(p, `staff.${i}`))),
      addButtons: CATEGORIES.map(key => ({ key, label: `HEARTH.Editor.add.${key}` })),
      menu: tavern.menu.map((entry, index) => {
        const listed = PriceList.price(list, entry);
        const base = PriceList.base(list, entry);
        return {
          ...entry, index,
          room: entry.category === "room",
          categories: CATEGORIES.map(value => ({ value, label: `HEARTH.Category.${value}`, selected: value === entry.category })),
          levelChoices: levels(entry.minLevel, everyone),
          priceField: MoneyField.context({
            id: `${this.id}-price-${entry.id}`, name: `menu.${index}.price`,
            label: `${game.i18n.localize("HEARTH.Editor.price")} ${entry.name}`,
            value: entry.price, placeholder: listed ?? entry.itemPrice
          }),
          baseText: base === null ? game.i18n.localize("HEARTH.noPrice") : system.formatMoney(base)
        };
      }),
      bookings: Rooms.active(tavern.bookings, game.time.worldTime).map(b => ({
        ...b,
        room: tavern.menu.find(e => e.id === b.entryId)?.name ?? "",
        nights: Rooms.nightsLeft(b, game.time.worldTime, WorldClock.units().secondsPerDay)
      })),
      hasTrackers: TrackerBridge.available,
      hostLinked: !!tavern.owner.ref,
      npcs: npcs.map(n => ({ ...n, selected: n.key === tavern.npcKey })),
      groupChoices: levels(tavern.attitude.group, auto),
      characters: system.playerCharacters().map(actor => ({
        id: actor.id, name: actor.name, choices: levels(tavern.attitude.personal[actor.id], auto)
      })),
      factors: LEVELS.map(key => ({ key, label: `HEARTH.Level.${key}`, value: tavern.factors[key] }))
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.#syncPage();
    MoneyField.bind(this.element);
    const zone = this.element.querySelector("[data-drop]");
    zone.addEventListener("dragover", event => event.preventDefault());
    zone.addEventListener("drop", event => this.#onDrop(event));
    if (options.isFirstRender) {
      this.element.querySelector('[data-page="menu"]').addEventListener("dragenter", () => this.#showPage("menu"));
    }
  }

  /** All pages stay in the form; switching only changes which one is visible, so no input is lost. */
  #showPage(page) {
    if (page === this.page) return;
    this.page = page;
    this.#syncPage();
    this.element.querySelector(".hearth-body").scrollTop = 0;
  }

  #syncPage() {
    for (const button of this.element.querySelectorAll("[data-page]")) {
      button.classList.toggle("active", button.dataset.page === this.page);
    }
    for (const panel of this.element.querySelectorAll("[data-panel]")) panel.hidden = panel.dataset.panel !== this.page;
  }

  static #onShowPage(event, target) {
    this.#showPage(target.dataset.page);
  }

  async #onDrop(event) {
    event.preventDefault();
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if (!["Item", "Folder"].includes(data?.type) || !data.uuid) return;
    const added = await TavernStore.addByUuid(this.tavernId, data.uuid);
    if (!added) ui.notifications.warn("HEARTH.Editor.nothingAdded", { localize: true });
    this.render();
  }

  static async #save(event, form, formData) {
    const wasOpen = TavernStore.get(this.tavernId).open;
    await TavernStore.update(this.tavernId, async before => {
      const tavern = TavernModel.applyForm(before, formData.object);
      const relink = async (old, next) => Person.relink(old, next, await CampaignBuilderBridge.read(next.ref));
      await relink(before.owner, tavern.owner);
      for (const person of tavern.staff) await relink(before.staff.find(p => p.id === person.id), person);
      // New opening hours apply at once; later the clock only acts at opening and closing time.
      if (Hours.isAuto(tavern.hours) && JSON.stringify(tavern.hours) !== JSON.stringify(before.hours)) {
        tavern.open = TavernClock.isOpenNow(tavern.hours);
      }
      // A newly set till starts at that value; an emptied field stops counting.
      if (tavern.cashBase !== before.cashBase && tavern.cash === before.cash) tavern.cash = tavern.cashBase;
      if (tavern.restockDays !== before.restockDays) tavern.lastRestock = game.time.worldTime;
      return tavern;
    });
    if (wasOpen && !TavernStore.get(this.tavernId).open) OrderService.warnUnpaid(this.tavernId, "closed");
    this.render({ window: { title: this.title } });
  }

  static async #change(change) {
    await TavernStore.update(this.tavernId, tavern => {
      change(tavern);
      return tavern;
    });
    this.render();
  }

  static #restock() {
    return TavernEditor.#change.call(this, t => {
      Restock.apply(t);
      t.lastRestock = game.time.worldTime;
    });
  }

  static #freeRoom(event, target) {
    return TavernEditor.#change.call(this, t => (t.bookings = t.bookings.filter(b => b.id !== target.dataset.id)));
  }

  static #addStaff() {
    return TavernEditor.#change.call(this, t => t.staff.push({ id: foundry.utils.randomID() }));
  }

  static #removeStaff(event, target) {
    return TavernEditor.#change.call(this, t => (t.staff = t.staff.filter(p => p.id !== target.dataset.id)));
  }

  static #addEntry(event, target) {
    const { category } = target.dataset;
    const name = game.i18n.localize(`HEARTH.Editor.new.${category}`);
    return TavernEditor.#change.call(this, t => t.menu.push(TavernStore.menuEntry({ category, name })));
  }

  static #removeEntry(event, target) {
    return TavernEditor.#change.call(this, t => (t.menu = t.menu.filter(e => e.id !== target.dataset.id)));
  }
}
