import { MODULE_ID } from "./constants.mjs";
import { TavernManager } from "./apps/tavern-manager.mjs";
import { PlayerTavern } from "./apps/player-tavern.mjs";

/** The button in the token controls: the manager for GMs, the open houses for players. */
export class EntryPoints {
  static register() {
    Hooks.on("getSceneControlButtons", controls => {
      const tools = controls.tokens?.tools;
      if (!tools) return;
      tools[MODULE_ID] = {
        name: MODULE_ID,
        order: Object.keys(tools).length,
        title: game.user.isGM ? "HEARTH.Manager.title" : "HEARTH.Tavern.title",
        icon: "fa-solid fa-beer-mug-empty",
        button: true,
        visible: true,
        onChange: () => (game.user.isGM ? TavernManager.open() : PlayerTavern.open())
      };
    });
  }
}
