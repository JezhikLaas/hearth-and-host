import { MODULE_ID, PLACE_FLAG, SETTINGS, UPSTREAM } from "../constants.mjs";
import { ModuleSettings } from "../settings.mjs";

/**
 * Hidden regions and where each character is. While Bazaar & Barter is active (and offers its
 * `places` API) it holds both, so the GM sets them once; otherwise this module keeps its own.
 */
export class Places {
  static get #shared() {
    const module = game.modules.get(UPSTREAM.BAZAAR_ID);
    return module?.active ? (module.api?.places ?? null) : null;
  }

  static get shared() {
    return !!Places.#shared;
  }

  static hidden() {
    return Places.#shared?.hiddenRegions() ?? ModuleSettings.get(SETTINGS.HIDDEN_REGIONS);
  }

  static setHidden(region, hide) {
    if (Places.#shared) return Places.#shared.setRegionHidden(region, hide);
    const rest = Places.hidden().filter(r => r !== region);
    return game.settings.set(MODULE_ID, SETTINGS.HIDDEN_REGIONS, hide ? [...rest, region] : rest);
  }

  /** @returns {string} Region the character is in, or "" for no restriction. */
  static of(actor) {
    if (!actor) return "";
    return Places.#shared ? Places.#shared.placeOf(actor) : (actor.getFlag(MODULE_ID, PLACE_FLAG) ?? "");
  }

  static set(actor, region) {
    if (Places.#shared) return Places.#shared.setPlace(actor, region);
    return region ? actor.setFlag(MODULE_ID, PLACE_FLAG, region) : actor.unsetFlag(MODULE_ID, PLACE_FLAG);
  }

  /** Region names that only Bazaar & Barter knows, so they can be chosen here too. */
  static foreignNames() {
    return Places.#shared?.regionNames() ?? [];
  }
}
