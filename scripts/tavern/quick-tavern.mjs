import { MODULE_ID } from "../constants.mjs";
import { CLASSES, HOSTS, STAFF, Quick } from "../logic/quick.mjs";
import { TavernPresets } from "./presets.mjs";
import { TavernStore } from "./tavern-store.mjs";
import { system } from "../integration/system.mjs";

/** An open tavern in one click, for when the group walks into one nobody prepared. */
export class QuickTavern {
  static choices() {
    return Object.keys(CLASSES).map(key => ({ key, label: `HEARTH.Quick.class.${key}` }));
  }

  static #name(noun, adjective) {
    return game.i18n.format("HEARTH.Quick.name", {
      adjective: game.i18n.localize(`HEARTH.Quick.adjective.${adjective}`),
      noun: game.i18n.localize(`HEARTH.Quick.noun.${noun}`)
    });
  }

  static #entry({ category, ware, rooms }) {
    const [preset, item] = ware.split(".");
    const price = system.presetPrice(preset, item, TavernPresets.all[preset].menu.find(([, key]) => key === item)[2]);
    const name = game.i18n.localize(`${system.textRoot}.Preset.${preset}.menu.${item}`);
    return { ...TavernStore.menuEntry({ category, name }), price, qty: rooms };
  }

  /** @returns {Promise<string>} Id of the new tavern, open and without opening hours. */
  static async create(key, region = "") {
    const names = new Set(TavernStore.list().map(t => t.tavern.name));
    const data = system.quickData ?? { classes: CLASSES, hosts: HOSTS, staff: STAFF };
    const roll = Quick.compose(key, Math.random, (noun, adjective) => names.has(QuickTavern.#name(noun, adjective)), data);
    const t = path => game.i18n.localize(`${system.textRoot}.Quick.${path}`);
    const staff = data.staff[roll.staff];
    return TavernStore.create({
      name: QuickTavern.#name(roll.noun, roll.adjective),
      region,
      description: t(`description.${key}.d${roll.description}`),
      open: true,
      images: { sign: `modules/${MODULE_ID}/assets/signs/${roll.noun}.svg` },
      owner: { name: data.hosts[roll.host], description: t(`host.h${roll.host + 1}`) },
      staff: [{ id: foundry.utils.randomID(), name: staff, description: t(`staff.s${roll.staff + 1}`) }],
      menu: roll.menu.map(line => QuickTavern.#entry(line))
    });
  }
}
