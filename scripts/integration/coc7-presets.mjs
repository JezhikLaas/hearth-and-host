/**
 * Ready-made houses, instant taverns and articles for Call of Cthulhu. Prices are dollars per era
 * (rough guide values); a ware without a price in an era is not offered then.
 */
export const COC7_PRESETS = Object.freeze({
  diner: {
    sign: "cauldron", hours: ["06:00", "22:00"], cash: 120, restockDays: 2,
    owner: "Rosa Delgado", staff: [["benny", "Benny"]],
    menu: [
      ["drink", "coffee", {"standard": 0.05, "modern": 2}, 100],
      ["drink", "soda", {"standard": 0.05, "modern": 2.5}, 60],
      ["drink", "milk", {"standard": 0.05, "modern": 2}, 30],
      ["food", "eggs", {"standard": 0.3, "modern": 9}, 40],
      ["food", "sandwich", {"standard": 0.15, "modern": 7}, 40],
      ["food", "soup", {"standard": 0.1, "modern": 5}, 30],
      ["food", "pie", {"standard": 0.1, "modern": 4}, 16],
      ["goods", "lunchbox", {"standard": 0.35, "modern": 11}, 12],
    ]
  },
  speakeasy: {
    sign: "key", hours: ["20:00", "03:00"], cash: 300, restockDays: 5,
    owner: "Vincent Moran", staff: [["lola", "Lola"]],
    menu: [
      ["drink", "beer", {"standard": 0.25, "modern": 6}, 80],
      ["drink", "gin", {"standard": 0.5}, 40],
      ["drink", "whiskey", {"standard": 0.75, "modern": 9}, 30],
      ["drink", "cocktail", {"standard": 1, "modern": 14}, 30],
      ["drink", "imported", {"standard": 12, "modern": 90}, 4, "friendly"],
      ["food", "peanuts", {"standard": 0.05, "modern": 3}, 50],
      ["food", "plate", {"standard": 0.5, "modern": 16}, 10],
    ]
  },
  boarding: {
    sign: "moon", hours: ["07:00", "23:00"], cash: 200, restockDays: 7,
    owner: "Mrs. Agnes Hartwell", staff: [["clem", "Clem"]],
    menu: [
      ["drink", "tea", {"standard": 0.05, "modern": 2}, 40],
      ["food", "breakfast", {"standard": 0.35, "modern": 9}, 12],
      ["food", "supper", {"standard": 0.6, "modern": 15}, 12],
      ["goods", "laundry", {"standard": 0.25, "modern": 8}, 10],
      ["room", "shared", {"standard": 0.5, "modern": 30}, 6],
      ["room", "single", {"standard": 1.5, "modern": 70}, 4],
      ["room", "attic", {"standard": 1, "modern": 45}, 1, "friendly"],
    ]
  },
  hotel: {
    sign: "star", hours: ["06:00", "01:00"], cash: 1500, restockDays: 3,
    owner: "Mr. Reginald Ashby", staff: [["claire", "Claire"]],
    menu: [
      ["drink", "tableWater", {"standard": 0.2, "modern": 6}, 60],
      ["drink", "mocha", {"standard": 0.25, "modern": 6}, 60],
      ["drink", "champagne", {"standard": 10}, 6, "friendly"],
      ["drink", "wine", {"standard": 4, "modern": 60}, 20],
      ["food", "oysters", {"standard": 1.25, "modern": 30}, 12],
      ["food", "steak", {"standard": 2, "modern": 48}, 15],
      ["food", "dessert", {"standard": 0.6, "modern": 14}, 20],
      ["room", "room", {"standard": 5, "modern": 190}, 8],
      ["room", "suite", {"standard": 15, "modern": 480}, 2, "friendly"],
    ]
  },
});

/** Articles to pick from. A key with a dot is a ware of a house above, the others are named under `HEARTH.CoC.Catalog`. */
export const COC7_CATALOG = Object.freeze([
  { category: "drink", key: "diner.coffee", coins: {"standard": 0.05, "modern": 2} },
  { category: "drink", key: "diner.soda", coins: {"standard": 0.05, "modern": 2.5} },
  { category: "drink", key: "diner.milk", coins: {"standard": 0.05, "modern": 2} },
  { category: "drink", key: "speakeasy.beer", coins: {"standard": 0.25, "modern": 6} },
  { category: "drink", key: "speakeasy.gin", coins: {"standard": 0.5} },
  { category: "drink", key: "speakeasy.whiskey", coins: {"standard": 0.75, "modern": 9} },
  { category: "drink", key: "speakeasy.cocktail", coins: {"standard": 1, "modern": 14} },
  { category: "drink", key: "speakeasy.imported", coins: {"standard": 12, "modern": 90} },
  { category: "drink", key: "boarding.tea", coins: {"standard": 0.05, "modern": 2} },
  { category: "drink", key: "hotel.tableWater", coins: {"standard": 0.2, "modern": 6} },
  { category: "drink", key: "hotel.mocha", coins: {"standard": 0.25, "modern": 6} },
  { category: "drink", key: "hotel.champagne", coins: {"standard": 10} },
  { category: "drink", key: "hotel.wine", coins: {"standard": 4, "modern": 60} },
  { category: "drink", key: "water", coins: {"standard": 0.01, "modern": 1} },
  { category: "drink", key: "lemonade", coins: {"standard": 0.1, "modern": 4} },
  { category: "drink", key: "rum", coins: {"standard": 0.75, "modern": 9} },
  { category: "food", key: "diner.eggs", coins: {"standard": 0.3, "modern": 9} },
  { category: "food", key: "diner.sandwich", coins: {"standard": 0.15, "modern": 7} },
  { category: "food", key: "diner.soup", coins: {"standard": 0.1, "modern": 5} },
  { category: "food", key: "diner.pie", coins: {"standard": 0.1, "modern": 4} },
  { category: "food", key: "speakeasy.peanuts", coins: {"standard": 0.05, "modern": 3} },
  { category: "food", key: "speakeasy.plate", coins: {"standard": 0.5, "modern": 16} },
  { category: "food", key: "boarding.breakfast", coins: {"standard": 0.35, "modern": 9} },
  { category: "food", key: "boarding.supper", coins: {"standard": 0.6, "modern": 15} },
  { category: "food", key: "hotel.oysters", coins: {"standard": 1.25, "modern": 30} },
  { category: "food", key: "hotel.steak", coins: {"standard": 2, "modern": 48} },
  { category: "food", key: "hotel.dessert", coins: {"standard": 0.6, "modern": 14} },
  { category: "food", key: "hotdog", coins: {"standard": 0.05, "modern": 4} },
  { category: "food", key: "burger", coins: {"standard": 0.15, "modern": 9} },
  { category: "food", key: "fish", coins: {"standard": 0.4, "modern": 14} },
  { category: "goods", key: "diner.lunchbox", coins: {"standard": 0.35, "modern": 11} },
  { category: "goods", key: "boarding.laundry", coins: {"standard": 0.25, "modern": 8} },
  { category: "goods", key: "cigarettes", coins: {"standard": 0.15, "modern": 9} },
  { category: "goods", key: "newspaper", coins: {"standard": 0.02, "modern": 2} },
  { category: "room", key: "boarding.shared", coins: {"standard": 0.5, "modern": 30} },
  { category: "room", key: "boarding.single", coins: {"standard": 1.5, "modern": 70} },
  { category: "room", key: "boarding.attic", coins: {"standard": 1, "modern": 45} },
  { category: "room", key: "hotel.room", coins: {"standard": 5, "modern": 190} },
  { category: "room", key: "hotel.suite", coins: {"standard": 15, "modern": 480} },
  { category: "room", key: "cot", coins: {"standard": 0.25, "modern": 20} },
  { category: "room", key: "double", coins: {"standard": 2.5, "modern": 110} },
]);

/** Instant taverns, in the shape of `CLASSES`, `HOSTS` and `STAFF` of logic/quick.mjs. */
export const COC7_QUICK = Object.freeze({
  hosts: Object.freeze(["Martha Quinn", "Arthur Bell", "Rose Calloway", "Walter Finch", "Irene Holt", "Leonard Price", "Clara Moss", "Frank Delaney", "Edith Ward", "Samuel Reyes", "Vera Lind", "Otto Brandt"]),
  staff: Object.freeze(["Billy", "Sadie", "Tom", "Dot", "Lou", "Nora", "Sal", "Kit"]),
  classes: Object.freeze({
    simple: {
      drink: [3, ["diner.coffee", "diner.soda", "diner.milk", "speakeasy.beer"]],
      food: [2, ["diner.sandwich", "diner.soup", "diner.eggs", "speakeasy.peanuts"]],
      goods: [1, ["diner.lunchbox"]],
      rooms: [["boarding.shared", 3, 8]],
      roomPicks: 1,
    },
    decent: {
      drink: [3, ["diner.coffee", "speakeasy.beer", "speakeasy.whiskey", "boarding.tea"]],
      food: [2, ["boarding.supper", "boarding.breakfast", "speakeasy.plate", "diner.pie"]],
      goods: [1, ["boarding.laundry"]],
      rooms: [["boarding.single", 2, 5], ["boarding.shared", 2, 4], ["boarding.attic", 1, 1]],
      roomPicks: 2,
    },
    fine: {
      drink: [3, ["hotel.tableWater", "hotel.mocha", "hotel.wine", "speakeasy.cocktail"]],
      food: [3, ["hotel.oysters", "hotel.steak", "hotel.dessert"]],
      goods: [0, []],
      rooms: [["hotel.room", 3, 8], ["hotel.suite", 1, 2]],
      roomPicks: 2,
    },
  })
});
