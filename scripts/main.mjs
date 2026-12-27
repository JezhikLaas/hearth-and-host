/**
 * Entry point. Registers hooks only; all logic lives in dedicated classes.
 * @module main
 */
import { MODULE_ID, SETTINGS, UPSTREAM } from "./constants.mjs";
import { Logger } from "./logger.mjs";
import { ModuleSettings } from "./settings.mjs";
import { EntryPoints } from "./entry-points.mjs";
import { Regions } from "./logic/regions.mjs";
import { DaggerheartAdapter } from "./integration/daggerheart-adapter.mjs";
import { TavernStore } from "./tavern/tavern-store.mjs";
import { TavernClock } from "./tavern/tavern-clock.mjs";
import { TavernPresets } from "./tavern/presets.mjs";
import { QuickTavern } from "./tavern/quick-tavern.mjs";
import { Net } from "./service/net.mjs";
import { RequestStore } from "./service/request-store.mjs";
import { OrderService } from "./service/order-service.mjs";
import { TavernManager } from "./apps/tavern-manager.mjs";
import { PlayerTavern } from "./apps/player-tavern.mjs";
import { TavernEditor } from "./apps/tavern-editor.mjs";

/** GM: work through the players' inboxes. */
async function processInboxes(users = game.users) {
  if (!game.user.isActiveGM) return;
  for (const user of users) {
    await OrderService.processInbox(user.id).catch(error => Logger.error("Inbox failed.", error));
  }
}

/** Player: show what happened to orders while away. */
async function showNews() {
  if (game.user.isGM) return;
  const read = new Set(RequestStore.inbox(game.user.id).filter(e => e.type === "dismiss").map(e => e.requestId));
  for (const record of Object.values(RequestStore.book)) {
    if (record.userId !== game.user.id || record.status !== "result" || read.has(record.id)) continue;
    Hooks.callAll(`${MODULE_ID}.resolved`, record);
    await Net.request("dismiss", { id: record.id }).catch(error => Logger.warn("Dismiss failed.", error));
  }
}

/** Re-render our windows of the given classes, if open. */
function refresh(...classes) {
  for (const app of foundry.applications.instances.values()) {
    if (classes.some(c => app instanceof c)) app.render();
  }
}

Hooks.once("init", () => {
  if (game.system.id !== "daggerheart") {
    Logger.warn("Inactive: only the Daggerheart system is supported so far.");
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
  if (game.system.id !== "daggerheart") return;
  if (!DaggerheartAdapter.available) {
    ui.notifications.error("HEARTH.Error.noCurrencyModule", { localize: true });
    return;
  }
  Net.register();

  Hooks.on(`${MODULE_ID}.show`, ({ tavernId }) => PlayerTavern.open(tavernId));
  Hooks.on(`${MODULE_ID}.tavernChanged`, () => refresh(PlayerTavern, TavernManager));
  Hooks.on(`${MODULE_ID}.requested`, () => {
    if (game.user.isActiveGM) TavernManager.open();
  });
  Hooks.on(`${MODULE_ID}.resolved`, ({ ok, itemName, error }) => {
    const reason = ok ? "" : game.i18n.localize(`HEARTH.Error.${error}`);
    const text = game.i18n.format(`HEARTH.Tavern.${ok ? "approved" : "declined"}`, { name: itemName, reason });
    ui.notifications[ok ? "info" : "warn"](text);
    refresh(PlayerTavern);
  });

  // Edits reach open windows.
  Hooks.on("updateJournalEntry", entry => {
    if (!TavernStore.isTavern(entry)) return;
    refresh(TavernEditor, TavernManager);
    if (game.user.isActiveGM) {
      game.socket.emit(`module.${MODULE_ID}`, { kind: "event", type: "tavernChanged", data: {} });
      refresh(PlayerTavern);
    }
  });
  Hooks.on("updateWorldTime", (worldTime, dt) => {
    if (game.user.isActiveGM) TavernClock.tick(worldTime, dt);
  });
  // Orders outlive reloads: pick up the inboxes now, whenever one changes, and when this GM takes over.
  Hooks.on("updateUser", (user, changes) => {
    if (!changes.flags?.[MODULE_ID]) return;
    if (user.isSelf) refresh(PlayerTavern);
    processInboxes([user]);
  });
  Hooks.on("userConnected", () => {
    processInboxes();
    refresh(PlayerTavern);
  });
  // The first write of a world setting creates it. Bazaar & Barter may hold the hidden regions.
  const watched = [`${MODULE_ID}.${SETTINGS.REQUESTS}`, `${MODULE_ID}.${SETTINGS.HIDDEN_REGIONS}`,
    `${UPSTREAM.BAZAAR_ID}.hiddenRegions`];
  for (const hook of ["createSetting", "updateSetting"]) {
    Hooks.on(hook, setting => {
      if (watched.includes(setting.key)) refresh(PlayerTavern, TavernManager);
    });
  }
  Hooks.on("updateActor", (actor, changes) => {
    if (changes.flags?.[MODULE_ID] || changes.flags?.[UPSTREAM.BAZAAR_ID]) refresh(PlayerTavern, TavernManager);
  });
  processInboxes().then(() => {
    if (game.user.isActiveGM && RequestStore.open().length) TavernManager.open();
  });
  showNews();
  Logger.info("Ready.");
});
