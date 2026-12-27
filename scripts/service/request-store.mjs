import { MODULE_ID, SETTINGS } from "../constants.mjs";
import { ModuleSettings } from "../settings.mjs";

/**
 * Persistence of orders, in two places:
 * - the *book*, a world setting only the GM writes: requests waiting for a decision and unread results;
 * - each user's *inbox*, a flag on the own User document: what a player sent while no GM was connected.
 *   Inbox content is written by players and therefore checked again by the GM.
 */
export class RequestStore {
  static #queue = Promise.resolve();

  static get book() {
    return foundry.utils.deepClone(ModuleSettings.get(SETTINGS.REQUESTS));
  }

  static get(id) {
    return RequestStore.book[id] ?? null;
  }

  /** @returns {object[]} Requests that are still open, oldest first. */
  static open() {
    return Object.values(RequestStore.book).filter(r => r.status === "open").sort((a, b) => a.at - b.at);
  }

  /** GM: change the book. Queued, so two changes cannot overwrite each other. */
  static #write(change) {
    const run = RequestStore.#queue.then(async () => {
      const book = RequestStore.book;
      change(book);
      await game.settings.set(MODULE_ID, SETTINGS.REQUESTS, book);
    });
    RequestStore.#queue = run.catch(() => {});
    return run;
  }

  static put(record) {
    return RequestStore.#write(book => (book[record.id] = record));
  }

  static remove(id) {
    return RequestStore.#write(book => delete book[id]);
  }

  static inbox(userId) {
    const entries = game.users.get(userId)?.getFlag(MODULE_ID, "inbox") ?? {};
    return Object.values(foundry.utils.deepClone(entries)).sort((a, b) => a.at - b.at);
  }

  /** Player: leave a message for the GM. */
  static send(entry) {
    return game.user.setFlag(MODULE_ID, `inbox.${entry.id}`, entry);
  }

  static clear(userId, id) {
    return game.users.get(userId).unsetFlag(MODULE_ID, `inbox.${id}`);
  }
}
