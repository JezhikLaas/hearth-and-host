/**
 * The ONLY place that knows about the World & Campaign Builder. Nothing is imported from or
 * patched in it. Characters are read from its compendia: `module.api.getEntries` only knows the
 * current setting and returns nothing until its window was opened once.
 *
 * Re-check with every release: `FCBSetting.createCompendium` (pack label), `documents/entry.ts`
 * (`system.topic`, `system.img`).
 */
import { UPSTREAM } from "../constants.mjs";
import { Logger } from "../logger.mjs";

export class CampaignBuilderBridge {
  static get available() {
    return game.modules.get(UPSTREAM.CAMPAIGN_BUILDER_ID)?.active === true;
  }

  static get #characterTopic() {
    return game.modules.get(UPSTREAM.CAMPAIGN_BUILDER_ID)?.api?.TOPICS?.Character ?? UPSTREAM.CB_CHARACTER_TOPIC;
  }

  /** @returns {Promise<{uuid: string, label: string}[]>} NPCs of all settings, sorted by name. */
  static async npcs() {
    if (!CampaignBuilderBridge.available) return [];
    const fields = [`flags.${UPSTREAM.CAMPAIGN_BUILDER_ID}.${UPSTREAM.CB_TYPE_FLAG}`, "pages.name", "pages.system.topic"];
    const found = [];
    for (const pack of game.packs) {
      const { label, packageType } = pack.metadata;
      if (pack.documentName !== "JournalEntry" || packageType !== "world" || !label?.startsWith(UPSTREAM.CB_PACK_PREFIX)) continue;
      const setting = label.slice(UPSTREAM.CB_PACK_PREFIX.length);
      try {
        for (const e of await pack.getIndex({ fields })) {
          const type = e.flags?.[UPSTREAM.CAMPAIGN_BUILDER_ID]?.[UPSTREAM.CB_TYPE_FLAG];
          if (type !== UPSTREAM.CB_ENTRY_TYPE || e.pages?.[0]?.system?.topic !== CampaignBuilderBridge.#characterTopic) continue;
          found.push({ uuid: e.uuid, name: e.name, setting });
        }
      } catch (error) {
        Logger.warn(`Compendium "${label}" could not be read.`, error);
      }
    }
    const several = new Set(found.map(e => e.setting)).size > 1;
    return found
      .map(e => ({ uuid: e.uuid, label: several ? `${e.name} (${e.setting})` : e.name }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  /** @returns {Promise<{name: string, img: string}|null>} Null if it cannot be read (gone, inactive, no permission). */
  static async read(uuid) {
    if (!uuid || !CampaignBuilderBridge.available) return null;
    try {
      const entry = await fromUuid(uuid);
      const page = entry?.pages?.contents?.[0];
      return page ? { name: entry.name, img: page.system?.img ?? "" } : null;
    } catch {
      return null;
    }
  }
}
