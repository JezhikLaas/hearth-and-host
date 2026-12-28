/**
 * Entry point. Registers hooks only; all logic lives in dedicated classes.
 * @module main
 */
import { MODULE_ID, SETTINGS, UPSTREAM } from "./constants.mjs";
import { Logger } from "./logger.mjs";
import { ModuleSettings } from "./settings.mjs";
import { EntryPoints } from "./entry-points.mjs";
import { Regions } from "./logic/regions.mjs";
import { selectSystem, system } from "./integration/system.mjs";
import { TavernStore } from "./tavern/tavern-store.mjs";
import { TavernClock } from "./tavern/tavern-clock.mjs";
import { TavernPresets } from "./tavern/presets.mjs";
import { QuickTavern } from "./tavern/quick-tavern.mjs";
import { Net } from "./service/net.mjs";
import { OrderService } from "./service/order-service.mjs";
import { TavernManager } from "./apps/tavern-manager.mjs";
import { PlayerTavern } from "./apps/player-tavern.mjs";
import { TabView } from "./apps/tab-view.mjs";
import { TavernEditor } from "./apps/tavern-editor.mjs";

/** Re-render our windows of the given classes, if open. */
function refresh(...classes) {
  for (const app of foundry.applications.instances.values()) {
    if (classes.some(c => app instanceof c)) app.render();
  }
}

Hooks.once("init", () => {
  if (!selectSystem(game.system.id)) {
    Logger.warn("Inactive: this game system is not supported.");
    return;
  }
  ModuleSettings.register();
  EntryPoints.register();
  game.modules.get(MODULE_ID).api = {
    open: tavernId => PlayerTavern.open(tavernId),
    openManager: () => TavernManager.open(),
    listTaverns: () => TavernStore.list(),
    createPreset: key => TavernPresets.create(key),
    createQuick: (priceClass, region) => QuickTavern.create(priceClass, region),
    regionNames: () => Regions.names(TavernStore.list().map(t => t.tavern))
  };
});

Hooks.once("ready", () => {
  if (!system) return;
  if (!system.available) {
    ui.notifications.error(system.unavailableError, { localize: true });
    return;
  }
  Net.register();

  Hooks.on(`${MODULE_ID}.show`, ({ tavernId }) => PlayerTavern.open(tavernId));
  Hooks.on(`${MODULE_ID}.summoned`, ({ tavernId, actorUuid }) => PlayerTavern.open(tavernId, actorUuid));
  Hooks.on(`${MODULE_ID}.tavernChanged`, () => refresh(PlayerTavern, TavernManager, TabView));
  Hooks.on(`${MODULE_ID}.unpaid`, ({ tavernId, tavernName, total, reason }) => {
    if (!game.user.isActiveGM) return;
    const data = { name: tavernName, total: system.formatMoney(total) };
    ui.notifications.warn(game.i18n.format(`HEARTH.Tab.unpaid.${reason}`, data), { permanent: true });
    TabView.open(tavernId);
  });

  // Edits reach open windows.
  Hooks.on("updateJournalEntry", entry => {
    if (!TavernStore.isTavern(entry)) return;
    refresh(TavernEditor, TavernManager, TabView);
    if (game.user.isActiveGM) {
      game.socket.emit(`module.${MODULE_ID}`, { kind: "event", type: "tavernChanged", data: {} });
      refresh(PlayerTavern);
    }
  });
  Hooks.on("updateWorldTime", (worldTime, dt) => {
    if (!game.user.isActiveGM) return;
    TavernClock.tick(worldTime, dt).then(closed => closed.forEach(id => OrderService.warnUnpaid(id, "closed")));
  });
  Hooks.on("userConnected", () => refresh(PlayerTavern));
  // The first write of a world setting creates it. Bazaar & Barter may hold the hidden regions.
  const watched = [`${MODULE_ID}.${SETTINGS.HIDDEN_REGIONS}`,
    `${UPSTREAM.BAZAAR_ID}.hiddenRegions`];
  for (const hook of ["createSetting", "updateSetting"]) {
    Hooks.on(hook, setting => {
      if (watched.includes(setting.key)) refresh(PlayerTavern, TavernManager);
    });
  }
  Hooks.on("updateActor", (actor, changes) => {
    if (changes.flags?.[MODULE_ID] || changes.flags?.[UPSTREAM.BAZAAR_ID]) refresh(PlayerTavern, TavernManager);
  });
  Logger.info("Ready.");
});
