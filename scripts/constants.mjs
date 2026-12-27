/** Pure constants. No Foundry globals, so the logic modules can be unit tested. */
export const MODULE_ID = "hearth-and-host";
export const FLAG_TAVERN = "tavern";
export const SOCKET = `module.${MODULE_ID}`;

/** Actor flag: region the character is in (only used while Bazaar & Barter is not active). */
export const PLACE_FLAG = "region";

export const SETTINGS = Object.freeze({
  PRICE_LIST: "priceList",
  LEDGER: "ledger",
  HIDDEN_REGIONS: "hiddenRegions",
  REQUESTS: "requests",
  POSITIVE_BARS: "positiveBars",
  NEGATIVE_BARS: "negativeBars"
});

/** Attitude levels, worst first. */
export const LEVELS = Object.freeze(["hostile", "distrustful", "neutral", "friendly", "allied"]);

/** Default price factors in percent of the base price. */
export const DEFAULT_FACTORS = Object.freeze({
  hostile: 150, distrustful: 120, neutral: 100, friendly: 90, allied: 80
});

/** Sections of the menu. */
export const CATEGORIES = Object.freeze(["drink", "food", "goods", "room"]);

/** Item types that can be linked to a menu entry. */
export const ITEM_TYPES = Object.freeze(["weapon", "armor", "consumable", "loot"]);

export const MAX_QTY = 99;
export const LEDGER_LIMIT = 500;

export const UPSTREAM = Object.freeze({
  SYSTEM_ID: "daggerheart",
  CURRENCY_ID: "daggerheart-currency",
  TRACKERS_ID: "fcb-npc-trackers",
  BAZAAR_ID: "bazaar-and-barter",
  CAMPAIGN_BUILDER_ID: "campaign-builder",
  /** Label prefix of the world compendium the Campaign Builder creates for every setting. */
  CB_PACK_PREFIX: "FCB - ",
  CB_TYPE_FLAG: "campaignBuilderType",
  CB_ENTRY_TYPE: "campaign-builder.entry2",
  CB_CHARACTER_TOPIC: 1
});

export const TEMPLATE_ROOT = `modules/${MODULE_ID}/templates`;
