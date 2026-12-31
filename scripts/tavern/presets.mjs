import { MODULE_ID } from "../constants.mjs";
import { TavernStore } from "./tavern-store.mjs";
import { TavernClock } from "./tavern-clock.mjs";
import { system } from "../integration/system.mjs";

/**
 * The ready-made houses. Menu: [category, key, price in coins, quantity or rooms, minimum level].
 * Texts come from `HEARTH.Preset.<key>`.
 */
export const PRESETS = Object.freeze({
  badger: {
    dir: "sleepy-badger", hours: ["07:00", "23:00"], cash: 200, restockDays: 3,
    owner: "Grete Ambros", staff: [["pim", "Pim"]],
    menu: [
      ["drink", "ale", 1, 40],
      ["drink", "cider", 2, 20],
      ["drink", "mead", 3, 8, "friendly"],
      ["food", "bread", 1, null],
      ["food", "stew", 2, 15],
      ["food", "pie", 4, 6],
      ["goods", "ration", 3, 10],
      ["room", "loft", 2, 6],
      ["room", "chamber", 6, 3]
    ]
  },
  anchor: {
    dir: "drunken-anchor", hours: ["16:00", "03:00"], cash: 300, restockDays: 5,
    owner: "Joris Kettler", staff: [["mara", "Mara"]],
    menu: [
      ["drink", "grog", 1, 60],
      ["drink", "rum", 3, 24],
      ["drink", "captain", 8, 4, "friendly"],
      ["food", "chowder", 2, 20],
      ["food", "fish", 4, 10],
      ["goods", "hardtack", 2, 30],
      ["room", "hammock", 1, 10],
      ["room", "cabin", 5, 2]
    ]
  },
  linden: {
    dir: "silver-linden", hours: ["10:00", "00:00"], cash: 800, restockDays: 7,
    owner: "Aurel Vintner", staff: [["elin", "Elin"]],
    menu: [
      ["drink", "white", 6, 24],
      ["drink", "red", 8, 18],
      ["drink", "cellar", 30, 3, "friendly"],
      ["food", "soup", 4, 12],
      ["food", "roast", 12, 6],
      ["food", "tart", 6, 8],
      ["room", "room", 15, 4],
      ["room", "suite", 40, 1, "friendly"]
    ]
  },
  cart: {
    dir: "pit-cart", hours: ["05:00", "22:00"], cash: 150, restockDays: 4,
    owner: "Brom Schlackenbart", staff: [["ida", "Ida"]],
    menu: [
      ["drink", "stout", 1, 50],
      ["drink", "spirit", 2, 20],
      ["food", "dumplings", 2, 18],
      ["food", "sausage", 3, 12],
      ["goods", "pack", 4, 8],
      ["room", "bunk", 1, 8]
    ]
  }
});

/** Creates ready-made houses. */
export class TavernPresets {
  /** The ready-made houses of the running system. */
  static get all() {
    return system.presets ?? PRESETS;
  }

  static choices() {
    return Object.keys(TavernPresets.all).map(value => ({ value, label: game.i18n.localize(`${system.textRoot}.Preset.${value}.name`) }));
  }

  /** Paintings are optional: a picture that is not there is left out instead of showing as broken. */
  static async #existing(path) {
    try {
      return (await fetch(path, { method: "HEAD" })).ok ? path : "";
    } catch {
      return "";
    }
  }

  /** @returns {Promise<string>} Id of the new tavern. */
  static async create(key) {
    const preset = TavernPresets.all[key];
    const t = field => game.i18n.localize(`${system.textRoot}.Preset.${key}.${field}`);
    const art = `modules/${MODULE_ID}/assets/houses/${preset.dir ?? `coc-${key}`}`;
    const [exterior, interior, owner, staff] = await Promise.all(
      ["exterior", "interior", "owner", "staff-01"].map(name => TavernPresets.#existing(`${art}/${name}.webp`))
    );
    const hours = { auto: true, from: preset.hours[0], to: preset.hours[1] };
    return TavernStore.create({
      name: t("name"),
      location: t("location"),
      description: t("description"),
      hours,
      open: TavernClock.isOpenNow(hours),
      cash: system.presetCash(preset.cash),
      cashBase: system.presetCash(preset.cash),
      restockDays: preset.restockDays,
      lastRestock: game.time.worldTime,
      // Call of Cthulhu houses share their sign with the instant taverns.
      images: { exterior, interior, sign: preset.dir ? `${art}/sign.svg` : `modules/${MODULE_ID}/assets/signs/${preset.sign}.svg` },
      owner: { name: preset.owner, description: t("ownerDescription"), img: owner },
      staff: preset.staff.map(([id, name]) => ({ id, name, description: t("staffDescription"), img: staff })),
      menu: system.presetMenu(preset).map(([category, item, price, qty, minLevel = ""]) => ({
        ...TavernStore.menuEntry({ category, name: t(`menu.${item}`) }),
        price: system.presetPrice(key, item, price), qty, minLevel,
        // Supplies are refilled to the starting quantity; rooms are not a supply.
        restock: category === "room" ? null : qty
      }))
    });
  }
}
