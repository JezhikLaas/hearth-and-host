import { SETTINGS, UPSTREAM } from "../constants.mjs";
import { Attitude } from "../logic/attitude.mjs";
import { ModuleSettings } from "../settings.mjs";

/**
 * The only place that reads NPC Trackers, and only through its public API (0.7.0 or newer):
 * `listNpcs()` and `trackersFor()`. Works on every client.
 */
export class TrackerBridge {
  static get #api() {
    const module = game.modules.get(UPSTREAM.TRACKERS_ID);
    return module?.active && module.api?.trackersFor ? module.api : null;
  }

  static get available() {
    return !!TrackerBridge.#api;
  }

  /** @returns {Promise<{key: string, label: string}[]>} NPCs that have at least one tracker. */
  static async npcs() {
    const npcs = await TrackerBridge.#api?.listNpcs() ?? [];
    return npcs.map(({ key, name }) => ({ key, label: name }));
  }

  /** @returns {Promise<{trackerPersonal: string|null, trackerGroup: string|null}>} */
  static async levels(npcKey, actor) {
    const api = TrackerBridge.#api;
    const result = { trackerPersonal: null, trackerGroup: null };
    if (!api || !npcKey) return result;
    const positive = Attitude.labels(ModuleSettings.get(SETTINGS.POSITIVE_BARS));
    const negative = Attitude.labels(ModuleSettings.get(SETTINGS.NEGATIVE_BARS));
    for (const { personal, bars } of await api.trackersFor({ npcKey, actorUuid: actor?.uuid })) {
      const level = Attitude.levelFromScore(Attitude.score(bars, positive, negative));
      if (!level) continue;
      if (personal) result.trackerPersonal ??= level;
      else result.trackerGroup ??= level;
    }
    return result;
  }
}
