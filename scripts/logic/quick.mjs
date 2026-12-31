/** Pure dice rolls for a tavern made up on the spot. `random` returns [0, 1). */
export const NOUNS = Object.freeze(["rooster", "tankard", "moon", "star", "key", "cauldron"]);
export const ADJECTIVES = Object.freeze(["golden", "merry", "old", "thirsty", "crooked", "cheerful", "tired", "last"]);
export const HOSTS = Object.freeze([
  "Berta Lohmann", "Jost Harder", "Alma Finke", "Korbin Stahl", "Mirela Tann", "Osric Pell",
  "Hanne Durst", "Fenn Abernach", "Ylva Rook", "Tamsin Ode", "Borin Kupferkessel", "Nerys Vale"
]);
export const STAFF = Object.freeze(["Lene", "Tjark", "Ona", "Bero", "Fia", "Malte", "Sefa", "Rurik"]);
export const DESCRIPTIONS = 3;

/**
 * What each price class offers. Wares are `preset.key` of the ready-made houses, which supply text and price.
 * Each group is [number of picks, wares]; rooms also have a range for how many there are.
 */
export const CLASSES = Object.freeze({
  simple: {
    drink: [3, ["badger.ale", "cart.stout", "anchor.grog", "badger.cider"]],
    food: [2, ["badger.bread", "badger.stew", "cart.sausage", "cart.dumplings"]],
    goods: [1, ["badger.ration"]],
    rooms: [["badger.loft", 3, 8], ["cart.bunk", 3, 8], ["anchor.hammock", 3, 8]],
    roomPicks: 1
  },
  decent: {
    drink: [3, ["badger.ale", "badger.cider", "anchor.rum", "badger.mead"]],
    food: [2, ["badger.stew", "badger.pie", "anchor.chowder", "anchor.fish"]],
    goods: [1, ["cart.pack"]],
    rooms: [["badger.chamber", 2, 5], ["anchor.cabin", 1, 3], ["badger.loft", 3, 6]],
    roomPicks: 2
  },
  fine: {
    drink: [3, ["linden.white", "linden.red", "linden.cellar", "badger.mead"]],
    food: [3, ["linden.soup", "linden.roast", "linden.tart"]],
    goods: [0, []],
    rooms: [["linden.room", 2, 5], ["linden.suite", 1, 1]],
    roomPicks: 2
  }
});

export class Quick {
  /** `count` different entries, in the order of the list. */
  static pick(list, count, random) {
    const pool = list.map((value, index) => ({ value, index }));
    const picked = [];
    while (picked.length < count && pool.length) picked.push(...pool.splice(Math.floor(random() * pool.length), 1));
    return picked.sort((a, b) => a.index - b.index).map(p => p.value);
  }

  static one(list, random) {
    return list[Math.floor(random() * list.length)];
  }

  /** A name as `[noun, adjective]` that `taken` does not reject, as long as there is one. */
  static name(random, taken = () => false) {
    const all = NOUNS.flatMap(noun => ADJECTIVES.map(adjective => [noun, adjective]));
    const free = all.filter(([noun, adjective]) => !taken(noun, adjective));
    return Quick.one(free.length ? free : all, random);
  }

  static compose(key, random, taken, { classes = CLASSES, hosts = HOSTS, staff = STAFF } = {}) {
    const offer = classes[key] ?? classes.decent;
    const [noun, adjective] = Quick.name(random, taken);
    const wares = ["drink", "food", "goods"].flatMap(category => {
      const [count, pool] = offer[category];
      return Quick.pick(pool, count, random).map(ware => ({ category, ware, rooms: null }));
    });
    const rooms = Quick.pick(offer.rooms, offer.roomPicks, random).map(([ware, min, max]) => (
      { category: "room", ware, rooms: min + Math.floor(random() * (max - min + 1)) }
    ));
    return {
      noun, adjective,
      description: 1 + Math.floor(random() * DESCRIPTIONS),
      host: Math.floor(random() * hosts.length),
      staff: Math.floor(random() * staff.length),
      menu: [...wares, ...rooms]
    };
  }
}
