import { MODULE_ID } from "../constants.mjs";
import { Attitude } from "../logic/attitude.mjs";
import { Order } from "../logic/order.mjs";
import { Person } from "../logic/person.mjs";
import { PriceList } from "../logic/price-list.mjs";
import { Pricing } from "../logic/pricing.mjs";
import { Regions } from "../logic/regions.mjs";
import { Rooms } from "../logic/rooms.mjs";
import { Hours } from "../logic/hours.mjs";
import { WorldClock } from "../tavern/world-clock.mjs";
import { TavernModel } from "../logic/tavern-model.mjs";
import { CampaignBuilderBridge } from "../integration/campaign-builder-bridge.mjs";
import { DaggerheartAdapter as system } from "../integration/daggerheart-adapter.mjs";
import { Places } from "../integration/places.mjs";
import { TrackerBridge } from "../integration/tracker-bridge.mjs";
import { TavernStore } from "../tavern/tavern-store.mjs";
import { ModuleSettings } from "../settings.mjs";
import { RequestStore } from "./request-store.mjs";

/** Error with a code that the requesting client translates (`HEARTH.Error.<code>`). */
export class OrderError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/**
 * Authoritative order logic. Everything that changes the world runs on the active GM client;
 * players reach it through {@link Net}. Without a GM a player's own client only reads
 * and leaves orders in its inbox.
 */
export class OrderService {
  static #processing = Promise.resolve();

  /** Set by Net: tells clients that something changed. */
  static emit = () => {};

  /** @returns {object[]} The houses a character can walk up to, open or not. */
  static openHouses(userId, { actorUuid } = {}) {
    const place = Places.of(actorUuid ? OrderService.#actor(userId, actorUuid) : null);
    return TavernStore.list()
      .filter(({ tavern }) => Regions.reachable(tavern, Places.hidden(), place))
      .map(({ id, tavern }) => ({
        id, region: tavern.region, name: tavern.name, location: tavern.location,
        sign: tavern.images.sign, closed: !tavern.open
      }));
  }

  static #actor(userId, actorUuid) {
    const user = game.users.get(userId);
    const actor = system.characters().find(a => a.uuid === actorUuid);
    if (!user || !actor || !actor.testUserPermission(user, "OWNER")) throw new OrderError("notYourActor");
    return actor;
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

  /** The filtered view of a house for one character. */
  static async view(userId, { tavernId, actorUuid }) {
    const tavern = TavernStore.get(tavernId);
    if (!tavern) throw new OrderError("gone");
    const actor = actorUuid ? OrderService.#actor(userId, actorUuid) : null;
    OrderService.#assertReachable(userId, tavern, actor);
    const isGM = game.users.get(userId)?.isGM;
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
    // A closed house shows its front only.
    if (!tavern.open && !isGM) return { tavern: { ...base, images: { ...base.images, interior: "" } }, menu: [] };
    base.owner = await OrderService.#person(tavern.owner);
    base.staff = await Promise.all(tavern.staff.map(p => OrderService.#person(p)));
    if (!actor) return { tavern: base, menu: [] };

    const level = await OrderService.level(tavern, actor);
    const welcome = Pricing.welcome(level, tavern.serveFrom);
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
        reason: price === null ? "noPrice" : !welcome ? "notServed" : left === 0 ? (room ? "noRoom" : "soldOut") : ""
      };
    });
    const wealth = system.wealth(actor);
    const { secondsPerDay } = WorldClock.units();
    const rooms = Rooms.active(tavern.bookings, game.time.worldTime).filter(b => b.actorUuid === actorUuid).map(b => ({
      name: tavern.menu.find(e => e.id === b.entryId)?.name ?? "",
      nights: Rooms.nightsLeft(b, game.time.worldTime, secondsPerDay)
    }));
    return {
      rooms,
      tavern: base, level, welcome, wealth, wealthText: system.formatMoney(wealth), menu,
      pending: OrderService.#waiting(userId, tavernId, actorUuid)
    };
  }

  static #waiting(userId, tavernId, actorUuid) {
    const mine = r => r.tavernId === tavernId && r.actorUuid === actorUuid;
    const known = RequestStore.open().filter(mine).map(r => ({ id: r.id, name: r.itemName }));
    const queued = RequestStore.inbox(userId).filter(e => e.type === "request" && mine(e) && !RequestStore.get(e.id))
      .map(e => ({ id: e.id, name: e.itemName, queued: true }));
    return [...known, ...queued];
  }

  /** Price and validate an order `{tavernId, actorUuid, lines, quoted}`. */
  static async #evaluate(userId, { tavernId, actorUuid, lines, quoted }) {
    const tavern = TavernStore.get(tavernId);
    if (!tavern) throw new OrderError("gone");
    const actor = OrderService.#actor(userId, actorUuid);
    OrderService.#assertReachable(userId, tavern, actor);
    const isGM = game.users.get(userId)?.isGM;
    if (!tavern.open && !isGM) throw new OrderError("closed");
    const wanted = Order.selection(lines);
    if (!wanted?.length) throw new OrderError("emptyOrder");
    const level = await OrderService.level(tavern, actor);
    if (!Pricing.welcome(level, tavern.serveFrom)) throw new OrderError("notServed");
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
    const total = Order.total(items);
    if (total !== quoted) throw new OrderError("priceChanged");
    if (total > system.wealth(actor)) throw new OrderError("tooExpensive");
    const label = Order.label(items.map(l => (l.room
      ? { qty: 1, name: game.i18n.format("HEARTH.Room.nights", { name: l.name, nights: l.qty }) }
      : l)));
    return { tavern, actor, items, total, label };
  }

  static #isDuplicate(entry, request, label) {
    return entry.tavernId === request.tavernId && entry.actorUuid === request.actorUuid && entry.itemName === label;
  }

  /** A guest orders. `quoted` is the total the player saw. */
  static async request(userId, request) {
    const asked = { ...request, id: request.id ?? foundry.utils.randomID() };
    const order = await OrderService.#evaluate(userId, asked);
    const isGM = game.users.get(userId)?.isGM;
    if (isGM || !order.tavern.confirm) {
      await OrderService.#execute(userId, asked);
      return { status: "done" };
    }
    if (RequestStore.open().some(r => r.id !== asked.id && OrderService.#isDuplicate(r, asked, order.label))) {
      throw new OrderError("alreadyPending");
    }
    await RequestStore.put({
      id: asked.id, status: "open", at: Date.now(), userId,
      tavernId: asked.tavernId, actorUuid: asked.actorUuid, lines: asked.lines, quoted: asked.quoted,
      itemName: order.label, actorName: order.actor.name, tavernName: order.tavern.name,
      userName: game.users.get(userId).name
    });
    OrderService.emit("requested");
    return { status: "pending" };
  }

  /** Player without a GM online: check what can be checked and leave the order in the inbox. */
  static async queue(userId, action, data) {
    const at = Date.now();
    if (action === "order") {
      const { label } = await OrderService.#evaluate(userId, data);
      if (RequestStore.inbox(userId).some(e => e.type === "request" && OrderService.#isDuplicate(e, data, label))) {
        throw new OrderError("alreadyPending");
      }
      await RequestStore.send({ ...data, id: foundry.utils.randomID(), type: "request", itemName: label, at });
    } else if (action === "dismiss") {
      await RequestStore.send({ id: `dismiss-${data.id}`, type: "dismiss", requestId: data.id, at });
    }
    return { status: "queued" };
  }

  /** GM: work through what a user left in the inbox. */
  static processInbox(userId) {
    const run = OrderService.#processing.then(async () => {
      for (const entry of RequestStore.inbox(userId)) {
        await OrderService.#receive(userId, entry);
        await RequestStore.clear(userId, entry.id);
      }
    });
    OrderService.#processing = run.catch(() => {});
    return run;
  }

  static async #receive(userId, entry) {
    if (entry.type === "dismiss") return OrderService.dismiss(userId, { id: entry.requestId });
    if (entry.type !== "request" || RequestStore.get(entry.id) || OrderService.#booked(entry.id)) return;
    const notice = { id: entry.id, userId, itemName: String(entry.itemName) };
    try {
      const result = await OrderService.request(userId, entry);
      if (result.status === "done") await OrderService.#report(notice, { ok: true });
    } catch (error) {
      await OrderService.#report(notice, { ok: false, error: error.code ?? "failed" });
    }
  }

  static #booked(requestId) {
    return ModuleSettings.ledger.some(r => r.requestId === requestId);
  }

  /** Tell the player how an order ended; kept in the book if the player is away. */
  static async #report({ id, userId, itemName }, { ok, error = "" }) {
    if (game.users.get(userId)?.active) {
      await RequestStore.remove(id);
      OrderService.emit("resolved", { to: userId, ok, itemName, error });
    } else {
      await RequestStore.put({ id, status: "result", at: Date.now(), userId, itemName, ok, error });
    }
    OrderService.emit("requested");
  }

  static async dismiss(userId, { id }) {
    const record = RequestStore.get(id);
    if (record?.userId === userId && record.status === "result") await RequestStore.remove(id);
  }

  /** Queued with all other tavern writes; checks again right before writing. */
  static #execute(userId, request) {
    return TavernStore.serialize(async () => {
      // An order is carried out once, even if the GM reloads in the middle of settling it.
      if (OrderService.#booked(request.id)) return;
      const { tavern, actor, items, total, label } = await OrderService.#evaluate(userId, request);
      // Everything needed to take the order back later.
      const lines = [];
      const { day, secondsPerMinute } = WorldClock.units();
      for (const { entryId, room, data, sourceUuid, qty } of items) {
        const line = { entryId, qty, counted: false, bookingId: null, items: [] };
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
        lines.push(line);
      }
      await system.setWealth(actor, system.wealth(actor) - total);
      if (tavern.cash !== null) tavern.cash += total;
      await TavernStore.write(request.tavernId, tavern);
      await ModuleSettings.addLedgerEntry({
        id: foundry.utils.randomID(), at: Date.now(), worldTime: game.time.worldTime,
        tavernId: request.tavernId, tavernName: tavern.name, actorUuid: actor.uuid, actorName: actor.name,
        itemName: label, price: total, lines, requestId: request.id
      });
      OrderService.emit("tavernChanged", { tavernId: request.tavernId });
    });
  }

  /** GM takes back an order from the ledger: money, items, stock, room and till. */
  static undo(recordId) {
    return TavernStore.serialize(async () => {
      const record = ModuleSettings.ledger.find(r => r.id === recordId);
      if (!record?.lines || record.undone) throw new OrderError("undoDone");
      const actor = system.characters().find(a => a.uuid === record.actorUuid);
      if (!actor) throw new OrderError("undoNoActor");
      // Check everything before changing anything.
      const needed = new Map();
      for (const { id, qty } of record.lines.flatMap(l => l.items)) needed.set(id, (needed.get(id) ?? 0) + qty);
      for (const [id, qty] of needed) {
        const item = actor.items.get(id);
        if (!item || system.quantity(item) < qty) throw new OrderError("undoItemGone");
      }
      for (const [id, qty] of needed) await system.take(actor.items.get(id), qty);
      const tavern = TavernStore.get(record.tavernId);
      if (tavern) {
        for (const line of record.lines) {
          const entry = tavern.menu.find(e => e.id === line.entryId);
          if (line.counted && entry && entry.qty !== null) entry.qty += line.qty;
        }
        const booked = new Set(record.lines.map(l => l.bookingId).filter(Boolean));
        tavern.bookings = tavern.bookings.filter(b => !booked.has(b.id));
        if (tavern.cash !== null) tavern.cash = Math.max(0, tavern.cash - record.price);
        await TavernStore.write(record.tavernId, tavern);
      }
      await system.setWealth(actor, system.wealth(actor) + record.price);
      await ModuleSettings.markUndone(record.id);
      OrderService.emit("tavernChanged", { tavernId: record.tavernId });
    });
  }

  static #openRequest(id) {
    const request = RequestStore.get(id);
    return request?.status === "open" ? request : null;
  }

  /** GM serves a waiting order. */
  static async approve(id) {
    const request = OrderService.#openRequest(id);
    if (!request) return;
    try {
      await OrderService.#execute(request.userId, request);
      await OrderService.#report(request, { ok: true });
    } catch (error) {
      await OrderService.#report(request, { ok: false, error: error.code ?? "failed" });
      throw error;
    }
  }

  static async reject(id) {
    const request = OrderService.#openRequest(id);
    if (request) await OrderService.#report(request, { ok: false, error: "rejected" });
  }

  /** The player takes back an order that still waits. */
  static async withdraw(userId, { id }) {
    const request = OrderService.#openRequest(id);
    if (!request || request.userId !== userId) throw new OrderError("gone");
    await RequestStore.remove(id);
    OrderService.emit("requested");
  }
}
