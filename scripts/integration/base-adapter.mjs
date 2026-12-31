/**
 * What all supported game systems have in common. A system adapter adds money and item types.
 * Everything system specific in the module goes through these static members.
 */
export class BaseAdapter {
  /** Item types that can be linked to a menu entry. */
  static itemTypes = Object.freeze([]);

  /** Item types that pile up in one inventory entry. */
  static stackable = Object.freeze(["consumable", "loot"]);

  /** The coins amounts are typed in, highest first: `{key, label, name, value}`. */
  static get denominations() {
    return [];
  }

  /** Prefix of the texts of ready-made houses, instant taverns and articles. */
  static textRoot = "HEARTH";

  static wealthText(actor) {
    return this.formatMoney(this.wealth(actor));
  }

  /** The menu of a ready-made house as offered in this world. */
  static presetMenu(preset) {
    return preset.menu;
  }

  /** Ready-made houses, articles and instant taverns of the system; null for the module's own. */
  static get presets() {
    return null;
  }

  static get catalog() {
    return null;
  }

  static get quickData() {
    return null;
  }

  static characters() {
    return game.actors.filter(a => a.type === "character");
  }

  /** Characters at least one player owns, sorted by name. */
  static playerCharacters() {
    return this.characters().filter(a => a.hasPlayerOwner).sort((a, b) => a.name.localeCompare(b.name));
  }

  static isWare(item) {
    return item?.documentName === "Item" && this.itemTypes.includes(item.type) && !item.actor;
  }

  static quantity(item) {
    return item.system.quantity ?? 1;
  }

  /** The price an item brings with it, per unit; null if the system has no item prices. */
  static itemPrice() {
    return null;
  }

  /** Price of a ware of a ready-made house; `coins` is the price written for Daggerheart. */
  static presetPrice(house, ware, coins) {
    return coins;
  }

  /** Till of a ready-made house. */
  static presetCash(coins) {
    return coins;
  }

  /** Make the copy of an item data ready for a new owner. */
  static prepareCopy(data) {
    delete data._id;
    delete data.folder;
    delete data.ownership;
    if ("equipped" in data.system) data.system.equipped = false;
    return data;
  }

  /**
   * Add `qty` units of `data` to the actor; consumables and loot stack.
   * @returns {Promise<{id: string, qty: number}[]>} Which items received how many units, for undo.
   */
  static async give(actor, data, sourceUuid, qty) {
    const stackable = this.stackable.includes(data.type);
    const existing = stackable && sourceUuid
      ? actor.items.find(i => i.type === data.type && i._stats?.compendiumSource === sourceUuid && i.name === data.name)
      : null;
    if (existing) {
      await existing.update({ "system.quantity": this.quantity(existing) + qty });
      return [{ id: existing.id, qty }];
    }
    const copy = this.prepareCopy(foundry.utils.deepClone(data));
    copy.system.quantity = stackable ? qty : 1;
    if (sourceUuid) copy._stats = { ...copy._stats, compendiumSource: sourceUuid };
    const copies = Array.from({ length: stackable ? 1 : qty }, () => foundry.utils.deepClone(copy));
    const created = await actor.createEmbeddedDocuments("Item", copies);
    return created.map(item => ({ id: item.id, qty: stackable ? qty : 1 }));
  }

  /** Remove `qty` units of an item from its actor. */
  static take(item, qty) {
    const left = this.quantity(item) - qty;
    return left > 0 ? item.update({ "system.quantity": left }) : item.delete();
  }
}
