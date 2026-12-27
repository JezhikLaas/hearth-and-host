import { ITEM_TYPES, UPSTREAM } from "../constants.mjs";

/** The only place that knows about Daggerheart and DH-Currency. */
export class DaggerheartAdapter {
  static get currency() {
    return game.modules.get(UPSTREAM.CURRENCY_ID)?.api;
  }

  static get available() {
    return game.system.id === UPSTREAM.SYSTEM_ID && !!DaggerheartAdapter.currency;
  }

  static formatMoney(value) {
    return DaggerheartAdapter.currency.format(value);
  }

  static characters() {
    return game.actors.filter(a => a.type === "character");
  }

  /** Characters at least one player owns, sorted by name. */
  static playerCharacters() {
    return DaggerheartAdapter.characters().filter(a => a.hasPlayerOwner).sort((a, b) => a.name.localeCompare(b.name));
  }

  static wealth(actor) {
    return actor.system.gold.coins;
  }

  static setWealth(actor, value) {
    return actor.update({ "system.gold.coins": value });
  }

  static isWare(item) {
    return item?.documentName === "Item" && ITEM_TYPES.includes(item.type) && !item.actor;
  }

  static quantity(item) {
    return item.system.quantity ?? 1;
  }

  /**
   * Add `qty` units of `data` to the actor; consumables and loot stack.
   * @returns {Promise<{id: string, qty: number}[]>} Which items received how many units, for undo.
   */
  static async give(actor, data, sourceUuid, qty) {
    const stackable = data.type === "consumable" || data.type === "loot";
    const existing = stackable && sourceUuid
      ? actor.items.find(i => i.type === data.type && i._stats?.compendiumSource === sourceUuid && i.name === data.name)
      : null;
    if (existing) {
      await existing.update({ "system.quantity": DaggerheartAdapter.quantity(existing) + qty });
      return [{ id: existing.id, qty }];
    }
    const copy = foundry.utils.deepClone(data);
    delete copy._id;
    delete copy.folder;
    delete copy.ownership;
    copy.system = { ...copy.system, quantity: stackable ? qty : 1 };
    if ("equipped" in copy.system) copy.system.equipped = false;
    if (sourceUuid) copy._stats = { ...copy._stats, compendiumSource: sourceUuid };
    const copies = Array.from({ length: stackable ? 1 : qty }, () => foundry.utils.deepClone(copy));
    const created = await actor.createEmbeddedDocuments("Item", copies);
    return created.map(item => ({ id: item.id, qty: stackable ? qty : 1 }));
  }

  /** Remove `qty` units of an item from its actor. */
  static take(item, qty) {
    const left = DaggerheartAdapter.quantity(item) - qty;
    return left > 0 ? item.update({ "system.quantity": left }) : item.delete();
  }
}
