import { CATEGORIES, FLAG_TAVERN, MODULE_ID } from "../constants.mjs";
import { TavernModel } from "../logic/tavern-model.mjs";
import { system } from "../integration/system.mjs";

/**
 * One tavern = one JournalEntry with the tavern in a flag. Players get no ownership,
 * so only GMs can write taverns. All writes run one after another.
 */
export class TavernStore {
  static #chain = Promise.resolve();

  static serialize(task) {
    const run = TavernStore.#chain.then(task);
    TavernStore.#chain = run.catch(() => {});
    return run;
  }

  static isTavern(entry) {
    return !!entry?.flags?.[MODULE_ID]?.[FLAG_TAVERN];
  }

  static list() {
    return game.journal.filter(e => TavernStore.isTavern(e))
      .map(e => ({ id: e.id, tavern: TavernStore.get(e.id) }))
      .sort((a, b) => a.tavern.name.localeCompare(b.tavern.name));
  }

  /** @returns {object|null} The normalized tavern. */
  static get(id) {
    const entry = game.journal.get(id);
    return TavernStore.isTavern(entry)
      ? TavernModel.normalize(foundry.utils.deepClone(entry.flags[MODULE_ID][FLAG_TAVERN]))
      : null;
  }

  static async create(data = {}) {
    const tavern = TavernModel.normalize(data);
    const entry = await JournalEntry.create({
      name: tavern.name, ownership: { default: 0 }, flags: { [MODULE_ID]: { [FLAG_TAVERN]: tavern } }
    });
    return entry.id;
  }

  /** The change function gets the current tavern and returns the new one (may be async). */
  static update(id, change) {
    return TavernStore.serialize(async () => TavernStore.write(id, await change(TavernStore.get(id))));
  }

  /** Unqueued write, only for code already running inside {@link TavernStore.serialize}. */
  static write(id, tavern) {
    const next = TavernModel.normalize(tavern);
    return game.journal.get(id).update({ name: next.name, [`flags.${MODULE_ID}.${FLAG_TAVERN}`]: next });
  }

  static delete(id) {
    return TavernStore.serialize(() => game.journal.get(id)?.delete());
  }

  /** A new menu entry, optionally standing for an item. */
  static menuEntry({ category = CATEGORIES[0], name = "", item = null } = {}) {
    return {
      id: foundry.utils.randomID(),
      category: item ? "goods" : category,
      name: item?.name ?? name,
      description: "",
      img: item?.img ?? "",
      price: null,
      itemPrice: item ? system.itemPrice(item) : null,
      qty: null,
      restock: null,
      minLevel: "",
      itemUuid: item?.uuid ?? null,
      itemData: item && !item.pack ? item.toObject() : null
    };
  }

  /** Put an Item, or every Item of a Folder, on the menu. @returns {Promise<number>} Number added. */
  static async addByUuid(id, uuid) {
    const document = await fromUuid(uuid);
    if (!document) return 0;
    let items = [document];
    if (document.documentName === "Folder") {
      items = await Promise.all(document.contents.map(c => (c instanceof foundry.abstract.Document ? c : fromUuid(c.uuid))));
    }
    const wares = items.filter(i => system.isWare(i));
    if (!wares.length) return 0;
    let added = 0;
    await TavernStore.update(id, tavern => {
      for (const item of wares) {
        if (tavern.menu.some(e => e.itemUuid === item.uuid)) continue;
        tavern.menu.push(TavernStore.menuEntry({ item }));
        added++;
      }
      return tavern;
    });
    return added;
  }

  /** Item data of a linked entry, or null if its source is gone. */
  static async itemData(entry) {
    if (entry.itemData) return foundry.utils.deepClone(entry.itemData);
    const item = entry.itemUuid ? await fromUuid(entry.itemUuid) : null;
    return item ? item.toObject() : null;
  }
}
