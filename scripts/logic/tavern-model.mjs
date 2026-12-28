import { CATEGORIES, DEFAULT_FACTORS, LEVELS } from "../constants.mjs";

/** Pure tavern data: defaults, normalization and form updates. */
export class TavernModel {
  /** @returns {object} A complete tavern; unknown or missing values are filled with defaults. */
  static normalize(raw = {}) {
    const text = v => (typeof v === "string" ? v : "");
    const level = v => (LEVELS.includes(v) ? v : "");
    const count = v => (Number.isInteger(v) && v > 0 ? v : null);
    const amount = v => (Number.isInteger(v) && v >= 0 ? v : null);
    // `ref` points to a Campaign Builder entry; refName/refImg are the last known copy of it.
    const person = p => ({
      name: text(p?.name), description: text(p?.description), img: text(p?.img),
      ref: text(p?.ref), refName: text(p?.refName), refImg: text(p?.refImg)
    });
    return {
      name: text(raw.name) || "Tavern",
      location: text(raw.location),
      region: text(raw.region).trim(),
      description: text(raw.description),
      hoursText: text(raw.hoursText),
      open: raw.open === true,
      hours: { auto: raw.hours?.auto === true, from: text(raw.hours?.from), to: text(raw.hours?.to) },
      // When rooms are given up in the morning.
      checkout: text(raw.checkout) || "10:00",
      // Money in the till in the smallest denomination; null means not counted.
      cash: amount(raw.cash),
      cashBase: amount(raw.cashBase),
      restockDays: amount(raw.restockDays) ?? 0,
      lastRestock: Number.isFinite(raw.lastRestock) ? raw.lastRestock : null,
      bookings: Object.values(raw.bookings ?? {}).filter(b => Number.isFinite(b?.until)).map(b => ({
        id: text(b.id), entryId: text(b.entryId), actorUuid: text(b.actorUuid), actorName: text(b.actorName), until: b.until
      })),
      // Characters who are in the house right now.
      guests: Object.values(raw.guests ?? {}).filter(g => g?.actorUuid).map(g => ({
        actorUuid: text(g.actorUuid), actorName: text(g.actorName)
      })),
      // What has been consumed and is not settled yet.
      tab: Object.values(raw.tab ?? {}).filter(l => l?.id && Number.isInteger(l.qty) && Number.isInteger(l.unit)).map(l => ({
        id: text(l.id), actorUuid: text(l.actorUuid), actorName: text(l.actorName), entryId: text(l.entryId),
        name: text(l.name), qty: l.qty, unit: l.unit, room: l.room === true, counted: l.counted === true,
        bookingId: text(l.bookingId) || null,
        items: Object.values(l.items ?? {}).map(i => ({ id: text(i.id), qty: i.qty }))
      })),
      npcKey: text(raw.npcKey),
      images: { exterior: text(raw.images?.exterior), interior: text(raw.images?.interior), sign: text(raw.images?.sign) },
      owner: person(raw.owner),
      staff: Object.values(raw.staff ?? {}).map((p, i) => ({ id: text(p?.id) || `staff${i}`, ...person(p) })),
      attitude: {
        group: level(raw.attitude?.group),
        personal: Object.fromEntries(Object.entries(raw.attitude?.personal ?? {}).map(([k, v]) => [k, level(v)]))
      },
      factors: Object.fromEntries(LEVELS.map(k => [k, count(raw.factors?.[k]) ?? DEFAULT_FACTORS[k]])),
      menu: Object.values(raw.menu ?? {}).map((e, i) => ({
        id: text(e?.id) || `entry${i}`,
        category: CATEGORIES.includes(e?.category) ? e.category : "drink",
        name: text(e?.name),
        description: text(e?.description),
        img: text(e?.img),
        price: count(e?.price),
        // What the linked item costs by itself (systems with item prices).
        itemPrice: count(e?.itemPrice),
        // Portions in stock, or the number of rooms; null means unlimited.
        qty: amount(e?.qty),
        restock: amount(e?.restock),
        minLevel: level(e?.minLevel),
        itemUuid: text(e?.itemUuid) || null,
        itemData: e?.itemData ?? null
      }))
    };
  }

  /** Apply flat form data (`"staff.0.name": "x"`) to a tavern and normalize the result. */
  static applyForm(tavern, flat) {
    const copy = structuredClone(tavern);
    for (const [path, value] of Object.entries(flat)) {
      const keys = path.split(".");
      if (keys.some(k => k === "__proto__" || k === "constructor" || k === "prototype")) continue;
      let node = copy;
      for (const key of keys.slice(0, -1)) node = node[key] ??= {};
      node[keys.at(-1)] = value;
    }
    return TavernModel.normalize(copy);
  }

  /** Whether a menu entry exists for a guest of this level. */
  static visible(entry, level) {
    return !!entry.name && (!entry.minLevel || LEVELS.indexOf(level) >= LEVELS.indexOf(entry.minLevel));
  }
}
