import { MODULE_ID, SOCKET } from "../constants.mjs";
import { Logger } from "../logger.mjs";
import { OrderError, OrderService } from "./order-service.mjs";

const TIMEOUT_MS = 10000;

/**
 * Request/response between a player and the active GM over the module socket,
 * plus events from the GM to the clients (fired locally as hook `hearth-and-host.<type>`).
 */
export class Net {
  static #waiting = new Map();

  static #handlers = {
    openHouses: (userId, data) => OrderService.openHouses(userId, data),
    view: (userId, data) => OrderService.view(userId, data),
    order: (userId, data) => OrderService.request(userId, data),
    withdraw: (userId, data) => OrderService.withdraw(userId, data),
    dismiss: (userId, data) => OrderService.dismiss(userId, data)
  };

  static register() {
    game.socket.on(SOCKET, (message, senderId) => Net.#receive(message, senderId));
    OrderService.emit = (type, data = {}) => {
      game.socket.emit(SOCKET, { kind: "event", type, data });
      Net.#fire(type, data);
    };
  }

  static async request(action, data = {}) {
    if (game.user.isActiveGM) return Net.#handlers[action](game.user.id, data);
    if (!game.users.activeGM) {
      // Looking around works without a GM; anything that changes the world waits in the inbox.
      if (action === "openHouses" || action === "view") return Net.#handlers[action](game.user.id, data);
      if (action === "withdraw") throw new OrderError("noAnswer");
      return OrderService.queue(game.user.id, action, data);
    }
    const id = foundry.utils.randomID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        Net.#waiting.delete(id);
        reject(new OrderError("noAnswer"));
      }, TIMEOUT_MS);
      Net.#waiting.set(id, { resolve, reject, timer });
      game.socket.emit(SOCKET, { kind: "request", id, action, userId: game.user.id, data });
    });
  }

  /** GM: open the tavern window on every player's screen. */
  static show(tavernId) {
    game.socket.emit(SOCKET, { kind: "event", type: "show", data: { tavernId } });
  }

  static #fire(type, data) {
    if (data.to && data.to !== game.user.id) return;
    Hooks.callAll(`${MODULE_ID}.${type}`, data);
  }

  static async #receive(message, senderId) {
    if (message.kind === "event") return Net.#fire(message.type, message.data ?? {});
    if (message.kind === "request") {
      if (!game.user.isActiveGM || !Object.hasOwn(Net.#handlers, message.action)) return;
      // Newer servers pass the real sender; otherwise trust the id in the message.
      const userId = senderId ?? message.userId;
      const reply = { kind: "response", id: message.id, to: userId };
      try {
        reply.result = await Net.#handlers[message.action](userId, message.data);
        reply.ok = true;
      } catch (error) {
        if (!error.code) Logger.error("Request failed.", error);
        reply.ok = false;
        reply.error = error.code ?? "failed";
      }
      return game.socket.emit(SOCKET, reply);
    }
    if (message.kind === "response" && message.to === game.user.id) {
      const waiting = Net.#waiting.get(message.id);
      if (!waiting) return;
      Net.#waiting.delete(message.id);
      clearTimeout(waiting.timer);
      if (message.ok) waiting.resolve(message.result);
      else waiting.reject(new OrderError(message.error));
    }
  }
}
