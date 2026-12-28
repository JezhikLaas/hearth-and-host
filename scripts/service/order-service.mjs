import { MODULE_ID } from "../constants.mjs";
import { Attitude } from "../logic/attitude.mjs";
import { Order } from "../logic/order.mjs";
import { Person } from "../logic/person.mjs";
import { PriceList } from "../logic/price-list.mjs";
import { Pricing } from "../logic/pricing.mjs";
import { Regions } from "../logic/regions.mjs";
import { Rooms } from "../logic/rooms.mjs";
import { Tab } from "../logic/tab.mjs";
import { Hours } from "../logic/hours.mjs";
import { WorldClock } from "../tavern/world-clock.mjs";
import { TavernModel } from "../logic/tavern-model.mjs";
import { CampaignBuilderBridge } from "../integration/campaign-builder-bridge.mjs";
import { system } from "../integration/system.mjs";
import { Places } from "../integration/places.mjs";
import { TrackerBridge } from "../integration/tracker-bridge.mjs";
import { TavernStore } from "../tavern/tavern-store.mjs";
import { ModuleSettings } from "../settings.mjs";

/** Error with a code that the requesting client translates (`HEARTH.Error.<code>`). */
export class OrderError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/**
 * Authoritative logic of a visit: entering, ordering, leaving and settling. Everything that changes the
 * world runs on the active GM client; players reach it through {@link Net}. Without a GM they can only look.
 * Ordering moves no money: it goes on the house's tab, which the GM settles by hand.
 */
export class OrderService {
  /** Set by Net: tells clients that something changed. */
  static emit = () => {};

  /** @returns {object[]} The houses a character can walk up to, open or not. */
  static openHouses(userId, { actorUuid } = {}) {
    const actor = actorUuid ? OrderService.#actor(userId, actorUuid) : null;
    const place = Places.of(actor);
    return TavernStore.list()
      .filter(({ tavern }) => Regions.reachable(tavern, Places.hidden(), place))
      .map(({ id, tavern }) => ({
        id, region: tavern.region, name: tavern.name, location: tavern.location,
        sign: tavern.images.sign, closed: !tavern.open, here: OrderService.#isInside(tavern, actorUuid)
      }));
  }

  static #actor(userId, actorUuid) {
    const user = game.users.get(userId);
    const actor = system.characters().find(a => a.uuid === actorUuid);
    if (!user || !actor || !actor.testUserPermission(user, "OWNER")) throw new OrderError("notYourActor");
    return actor;
  }

  static #isInside(tavern, actorUuid) {
    return tavern.guests.some(g => g.actorUuid === actorUuid);
  }

  /** Players only reach houses where their character can go; GMs always can, to prepare them. */
  static #assertReachable(userId, tavern, actor) {
    if (game.users.get(userId)?.isGM) return;
    if (!Regions.reachable(tavern, Places.hidden(), Places.of(actor))) throw new OrderError("unreachable");
  }

  static async level(tavern, actor) {
    // A host taken from the Campaign Builder needs no second link to the trackers.
    const npcKey = tavern.owner.ref || tavern.npcKey;
    // A player client without GM may not be able to read the trackers.
    const tracker = await TrackerBridge.levels(npcKey, actor).catch(() => ({}));
    return Attitude.resolve({
      manualPersonal: tavern.attitude.personal[actor.id],
      manualGroup: tavern.attitude.group,
      ...tracker
    });
  }

  /** Name, description and picture as guests see them; never the link itself. */
  static async #person(person) {
    return Person.shown(person, await CampaignBuilderBridge.read(person.ref));
  }

  /** The filtered view of a house for one character. The menu is for those inside. */
  static async view(userId, { tavernId, actorUuid }) {
    const tavern = TavernStore.get(tavernId);
    if (!tavern) throw new OrderError("gone");
    const actor = actorUuid ? OrderService.#actor(userId, actorUuid) : null;
    const isGM = game.users.get(userId)?.isGM;
    const inside = !!actor && OrderService.#isInside(tavern, actorUuid);
    // Whoever is inside stays, even if the region is hidden meanwhile.
    if (!inside) OrderService.#assertReachable(userId, tavern, actor);
    const base = {
      id: tavernId,
      name: tavern.name,
      location: tavern.location,
      description: tavern.description,
      hoursText: tavern.hoursText,
      hours: Hours.isAuto(tavern.hours) ? `${tavern.hours.from} – ${tavern.hours.to}` : "",
      open: tavern.open,
      images: tavern.images,
      owner: null,
      staff: []
    };
    // From outside a house shows its front only.
    if (!inside) {
      const images = tavern.open || isGM ? base.images : { ...base.images, interior: "" };
      return { inside, tavern: { ...base, images }, menu: [] };
    }
    base.owner = await OrderService.#person(tavern.owner);
    base.staff = await Promise.all(tavern.staff.map(p => OrderService.#person(p)));

    const level = await OrderService.level(tavern, actor);
    const welcome = Pricing.welcome(level);
    const list = ModuleSettings.priceList;
    // Entries reserved for better guests do not exist for anyone else.
    const menu = tavern.menu.filter(e => e.name && (isGM || TavernModel.visible(e, level))).map(e => {
      const price = Pricing.price(PriceList.base(list, e), tavern.factors, level);
      const room = e.category === "room";
      const left = room ? Rooms.free(e, tavern.bookings, game.time.worldTime) : e.qty;
      return {
        id: e.id,
        category: e.category,
        left,
        name: e.name,
        description: e.description,
        img: e.img,
        secret: !!e.minLevel,
        price,
        priceText: price === null ? "" : system.formatMoney(price),
        reason: price === null ? "noPrice"
          : !welcome ? "notServed"
            : !tavern.open && !isGM ? "closed"
              : left === 0 ? (room ? "noRoom" : "soldOut") : ""
      };
    });
    const { secondsPerDay } = WorldClock.units();
    const rooms = Rooms.active(tavern.bookings, game.time.worldTime).filter(b => b.actorUuid === actorUuid).map(b => ({
      name: tavern.menu.find(e => e.id === b.entryId)?.name ?? "",
      nights: Rooms.nightsLeft(b, game.time.worldTime, secondsPerDay)
    }));
    const own = tavern.tab.filter(l => l.actorUuid === actorUuid);
    const wealth = system.wealth(actor);
    return {
      inside, rooms, tavern: base, level, welcome, menu,
      wealth, wealthText: system.formatMoney(wealth),
      company: tavern.guests.filter(g => g.actorUuid !== actorUuid).map(g => g.actorName),
      tab: own.map(l => ({ text: OrderService.#describe(l), priceText: system.formatMoney(l.qty * l.unit) })),
      tabText: system.formatMoney(Tab.total(own))
    };
  }

  static #describe({ name, qty, room }) {
    return room
      ? game.i18n.format("HEARTH.Room.nights", { name, nights: qty })
      : Order.label([{ name, qty }]);
  }

  /** A character walks in. Nobody is in two houses at once. */
  static enter(userId, { tavernId, actorUuid }) {
    return TavernStore.serialize(async () => {
      const tavern = TavernStore.get(tavernId);
      if (!tavern) throw new OrderError("gone");
      const actor = OrderService.#actor(userId, actorUuid);
      if (OrderService.#isInside(tavern, actorUuid)) return { status: "inside" };
      OrderService.#assertReachable(userId, tavern, actor);
      if (!tavern.open && !game.users.get(userId)?.isGM) throw new OrderError("closed");
      for (const other of TavernStore.list()) {
        if (other.id !== tavernId) await OrderService.#remove(other.id, actorUuid);
      }
      tavern.guests.push({ actorUuid, actorName: actor.name });
      await TavernStore.write(tavernId, tavern);
      OrderService.emit("tavernChanged", { tavernId });
      return { status: "inside" };
    });
  }

  /**
   * GM brings every player character into a house and calls their players to the table. The house is
   * opened if need be, and the characters' place becomes its region.
   * @returns {Promise<number>} How many characters are inside now.
   */
  static summon(tavernId) {
    return TavernStore.serialize(async () => {
      const tavern = TavernStore.get(tavernId);
      if (!tavern) throw new OrderError("gone");
      const actors = system.playerCharacters();
      if (!actors.length) throw new OrderError("noCharacters");
      for (const actor of actors) {
        for (const other of TavernStore.list()) {
          if (other.id !== tavernId) await OrderService.#remove(other.id, actor.uuid);
        }
        if (tavern.region) await Places.set(actor, tavern.region);
        if (!OrderService.#isInside(tavern, actor.uuid)) tavern.guests.push({ actorUuid: actor.uuid, actorName: actor.name });
      }
      tavern.open = true;
      await TavernStore.write(tavernId, tavern);
      OrderService.emit("tavernChanged", { tavernId });
      for (const user of game.users) {
        if (!user.active || user.isGM) continue;
        const own = actors.filter(a => a.testUserPermission(user, "OWNER"));
        const actor = own.find(a => a === user.character) ?? own[0];
        if (actor) OrderService.emit("summoned", { to: user.id, tavernId, actorUuid: actor.uuid });
      }
      return actors.length;
    });
  }

  /** A character leaves; their consumption stays on the tab. */
  static leave(userId, { tavernId, actorUuid }) {
    return TavernStore.serialize(async () => {
      OrderService.#actor(userId, actorUuid);
      await OrderService.#remove(tavernId, actorUuid);
    });
  }

  /** GM shows someone the door, also a character that no longer exists. */
  static expel(tavernId, actorUuid) {
    return TavernStore.serialize(() => OrderService.#remove(tavernId, actorUuid));
  }

  /** Only inside {@link TavernStore.serialize}. */
  static async #remove(tavernId, actorUuid) {
    const tavern = TavernStore.get(tavernId);
    if (!tavern || !OrderService.#isInside(tavern, actorUuid)) return;
    tavern.guests = tavern.guests.filter(g => g.actorUuid !== actorUuid);
    await TavernStore.write(tavernId, tavern);
    OrderService.emit("tavernChanged", { tavernId });
    if (!tavern.guests.length) OrderService.warnUnpaid(tavernId, "left");
  }

  /** GM sends every guest out at once; the tab stays. */
  static dismiss(tavernId) {
    return TavernStore.serialize(async () => {
      const tavern = TavernStore.get(tavernId);
      if (!tavern?.guests.length) return;
      tavern.guests = [];
      await TavernStore.write(tavernId, tavern);
      OrderService.emit("tavernChanged", { tavernId });
      OrderService.warnUnpaid(tavernId, "left");
    });
  }

  /** Tell the GM about an open tab when the last guest goes or the house closes. */
  static warnUnpaid(tavernId, reason) {
    const tavern = TavernStore.get(tavernId);
    if (!tavern?.tab.length) return;
    OrderService.emit("unpaid", {
      tavernId, reason, tavernName: tavern.name, total: Tab.total(tavern.tab)
    });
  }

  /** Price and validate an order `{tavernId, actorUuid, lines, quoted}`. */
  static async #evaluate(userId, { tavernId, actorUuid, lines, quoted }) {
    const tavern = TavernStore.get(tavernId);
    if (!tavern) throw new OrderError("gone");
    const actor = OrderService.#actor(userId, actorUuid);
    if (!OrderService.#isInside(tavern, actorUuid)) throw new OrderError("notInside");
    const isGM = game.users.get(userId)?.isGM;
    if (!tavern.open && !isGM) throw new OrderError("closed");
    const wanted = Order.selection(lines);
    if (!wanted?.length) throw new OrderError("emptyOrder");
    const level = await OrderService.level(tavern, actor);
    if (!Pricing.welcome(level)) throw new OrderError("notServed");
    const list = ModuleSettings.priceList;

    const items = [];
    for (const { id, qty } of wanted) {
      const entry = tavern.menu.find(e => e.id === id && e.name && (isGM || TavernModel.visible(e, level)));
      if (!entry) throw new OrderError("gone");
      const unit = Pricing.price(PriceList.base(list, entry), tavern.factors, level);
      if (unit === null) throw new OrderError("noPrice");
      const room = entry.category === "room";
      if (room && Rooms.free(entry, tavern.bookings, game.time.worldTime) === 0) throw new OrderError("noRoom");
      if (!room && entry.qty !== null && qty > entry.qty) throw new OrderError("soldOut");
      let data = null;
      if (entry.itemUuid && !room) {
        data = await TavernStore.itemData(entry);
        if (!data) throw new OrderError("gone");
      }
      items.push({ entryId: id, name: entry.name, room, qty, unit, data, sourceUuid: entry.itemUuid });
    }
    if (Order.total(items) !== quoted) throw new OrderError("priceChanged");
    return { tavern, actor, items };
  }

  /** A guest orders: served at once and written on the tab. `quoted` is the total the player saw. */
  static order(userId, request) {
    return TavernStore.serialize(async () => {
      const { tavern, actor, items } = await OrderService.#evaluate(userId, request);
      const { day, secondsPerMinute } = WorldClock.units();
      for (const { entryId, name, room, data, sourceUuid, qty, unit } of items) {
        const line = {
          id: foundry.utils.randomID(), actorUuid: actor.uuid, actorName: actor.name,
          entryId, name, qty, unit, room, counted: false, bookingId: null, items: []
        };
        const entry = tavern.menu.find(e => e.id === entryId);
        if (room) {
          line.bookingId = foundry.utils.randomID();
          const until = Rooms.until(qty, {
            now: game.time.worldTime, minute: WorldClock.minuteOfDay(),
            checkout: Hours.parse(tavern.checkout) ?? 600, day, secondsPerMinute
          });
          tavern.bookings.push({ id: line.bookingId, entryId, actorUuid: actor.uuid, actorName: actor.name, until });
        } else if (entry.qty !== null) {
          entry.qty -= qty;
          line.counted = true;
        }
        // Food and drink are consumed; only linked items end up in the inventory.
        if (data) line.items = await system.give(actor, data, sourceUuid, qty);
        tavern.tab.push(line);
      }
      await TavernStore.write(request.tavernId, tavern);
      OrderService.emit("tavernChanged", { tavernId: request.tavernId });
      return { status: "served" };
    });
  }

  /**
   * GM takes a line off the tab: stock, room and items go back.
   * @returns {Promise<{missing: boolean}>} Whether an item was no longer there to take back.
   */
  static strike(tavernId, lineId) {
    return TavernStore.serialize(async () => {
      const tavern = TavernStore.get(tavernId);
      const line = tavern?.tab.find(l => l.id === lineId);
      if (!line) throw new OrderError("gone");
      let missing = false;
      const actor = system.characters().find(a => a.uuid === line.actorUuid);
      for (const { id, qty } of line.items) {
        const item = actor?.items.get(id);
        const have = item ? system.quantity(item) : 0;
        if (have < qty) missing = true;
        if (have) await system.take(item, Math.min(have, qty));
      }
      const entry = tavern.menu.find(e => e.id === line.entryId);
      if (line.counted && entry && entry.qty !== null) entry.qty += line.qty;
      tavern.bookings = tavern.bookings.filter(b => b.id !== line.bookingId);
      tavern.tab = tavern.tab.filter(l => l.id !== lineId);
      await TavernStore.write(tavernId, tavern);
      OrderService.emit("tavernChanged", { tavernId });
      return { missing };
    });
  }

  /**
   * GM closes the tab. No character's money is touched; `paid` goes into the till.
   * A discarded tab (nobody pays) counts as paid 0.
   * @param {string[]} expected  Line ids the GM saw; anything ordered since keeps the tab open.
   */
  static settle(tavernId, { paid = 0, discarded = false, expected } = {}) {
    return TavernStore.serialize(async () => {
      const tavern = TavernStore.get(tavernId);
      if (!tavern?.tab.length) throw new OrderError("gone");
      if (expected && tavern.tab.map(l => l.id).join() !== expected.join()) throw new OrderError("tabChanged");
      const amount = discarded ? 0 : Math.max(0, Math.floor(Number(paid) || 0));
      const rows = Tab.byGuest(tavern.tab);
      await ModuleSettings.addLedgerEntry({
        id: foundry.utils.randomID(), at: Date.now(), worldTime: game.time.worldTime,
        tavernId, tavernName: tavern.name, discarded,
        actorName: rows.map(r => r.name).join(", "),
        itemName: rows.map(r => `${r.name}: ${r.lines.map(l => OrderService.#describe(l)).join(", ")}`).join(" · "),
        price: Tab.total(tavern.tab), paid: amount
      });
      if (tavern.cash !== null) tavern.cash += amount;
      tavern.tab = [];
      await TavernStore.write(tavernId, tavern);
      OrderService.emit("tavernChanged", { tavernId });
    });
  }
}
