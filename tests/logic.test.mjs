import test from "node:test";
import assert from "node:assert/strict";
import { Pricing } from "../scripts/logic/pricing.mjs";
import { PriceList } from "../scripts/logic/price-list.mjs";
import { Order } from "../scripts/logic/order.mjs";
import { TavernModel } from "../scripts/logic/tavern-model.mjs";
import { Person } from "../scripts/logic/person.mjs";
import { Regions } from "../scripts/logic/regions.mjs";
import { Attitude } from "../scripts/logic/attitude.mjs";
import { Rooms } from "../scripts/logic/rooms.mjs";
import { Restock } from "../scripts/logic/restock.mjs";
import { Hours } from "../scripts/logic/hours.mjs";
import { Quick, CLASSES } from "../scripts/logic/quick.mjs";

test("prices follow the attitude and round up", () => {
  assert.equal(Pricing.price(5, {}, "neutral"), 5);
  assert.equal(Pricing.price(5, {}, "distrustful"), 6);
  assert.equal(Pricing.price(5, {}, "allied"), 4);
  assert.equal(Pricing.price(1, { allied: 10 }, "allied"), 1);
  assert.equal(Pricing.price(null, {}, "neutral"), null);
});

test("guests below the threshold are not served", () => {
  assert.equal(Pricing.welcome("hostile", "distrustful"), false);
  assert.equal(Pricing.welcome("distrustful", "distrustful"), true);
  assert.equal(Pricing.welcome("hostile", "hostile"), true);
});

test("own price beats the world list, which matches by category and name", () => {
  const list = PriceList.set([], { name: "Ale", category: "drink" }, 3);
  assert.equal(PriceList.base(list, { name: " ale ", category: "drink", price: null }), 3);
  assert.equal(PriceList.base(list, { name: "Ale", category: "drink", price: 7 }), 7);
  assert.equal(PriceList.base(list, { name: "Ale", category: "food", price: null }), null);
  assert.deepEqual(PriceList.set(list, { name: "Ale", category: "drink" }, null), []);
});

test("orders merge lines and reject nonsense", () => {
  assert.deepEqual(Order.selection([{ id: "a", qty: 1 }, { id: "a", qty: 2 }]), [{ id: "a", qty: 3 }]);
  assert.equal(Order.selection([{ id: "a", qty: 0 }]), null);
  assert.equal(Order.selection([{ id: "a", qty: 1.5 }]), null);
  assert.equal(Order.selection([{ id: "a", qty: 100 }]), null);
  assert.equal(Order.selection("x"), null);
  assert.equal(Order.total([{ qty: 2, unit: 3 }, { qty: 1, unit: 5 }]), 11);
  assert.equal(Order.label([{ qty: 2, name: "Ale" }, { qty: 1, name: "Stew" }]), "2× Ale, Stew");
});

test("tavern defaults, form updates and hidden menu entries", () => {
  const tavern = TavernModel.normalize({ staff: [{ name: "A" }], menu: [{ name: "Ale", category: "nope" }] });
  assert.equal(tavern.serveFrom, "distrustful");
  assert.equal(tavern.menu[0].category, "drink");
  const next = TavernModel.applyForm(tavern, { "staff.0.name": "B", "menu.0.minLevel": "friendly", "__proto__.x": 1 });
  assert.equal(next.staff[0].name, "B");
  assert.equal(next.menu[0].name, "Ale");
  assert.equal(TavernModel.visible(next.menu[0], "neutral"), false);
  assert.equal(TavernModel.visible(next.menu[0], "allied"), true);
  assert.equal({}.x, undefined);
});

test("people: linked entry, override and fallback copy", () => {
  const before = TavernModel.normalize({ owner: { name: "Old", img: "old.webp" } }).owner;
  const linked = Person.relink(before, { ...before, ref: "u1" }, { name: "Berta", img: "b.webp" });
  assert.deepEqual([linked.name, linked.refName], ["", "Berta"]);
  assert.equal(Person.shown(linked, { name: "Berta II", img: "c.webp" }).name, "Berta II");
  assert.equal(Person.shown(linked, null).img, "b.webp");
  assert.equal(Person.shown({ ...linked, name: "Tantchen" }, null).name, "Tantchen");
  const unlinked = Person.relink(linked, { ...linked, ref: "" }, null);
  assert.deepEqual([unlinked.name, unlinked.img, unlinked.refName], ["Berta", "b.webp", ""]);
});

test("regions and attitude", () => {
  assert.equal(Regions.reachable({ region: "North" }, ["North"]), false);
  assert.equal(Regions.reachable({ region: "North" }, [], "South"), false);
  assert.equal(Regions.reachable({ region: "" }, ["North"], "South"), true);
  assert.equal(Attitude.resolve({ manualGroup: "friendly", trackerPersonal: "hostile" }), "hostile");
});

test("rooms are held until check-out after the last night", () => {
  const entry = { id: "r", qty: 2 };
  const bookings = [{ entryId: "r", until: 100 }, { entryId: "r", until: 50 }, { entryId: "x", until: 100 }];
  assert.equal(Rooms.free(entry, bookings, 60), 1);
  assert.equal(Rooms.free({ id: "r", qty: null }, bookings, 0), null);
  const time = { now: 0, checkout: 600, day: 1440, secondsPerMinute: 60 };
  // Arriving at 20:00 for one night ends at 10:00 the next morning.
  assert.equal(Rooms.until(1, { ...time, minute: 1200 }), 14 * 3600);
  assert.equal(Rooms.until(2, { ...time, minute: 1200 }), 38 * 3600);
  // Arriving at exactly check-out time gets a full day.
  assert.equal(Rooms.until(1, { ...time, minute: 600 }), 24 * 3600);
  assert.equal(Rooms.nightsLeft({ until: 38 * 3600 }, 0, 86400), 2);
});

test("restock refills supplies and the till but not rooms", () => {
  const tavern = {
    restockDays: 2, lastRestock: null, cash: 5, cashBase: 100,
    menu: [{ category: "drink", qty: 1, restock: 10 }, { category: "room", qty: 1, restock: 3 }]
  };
  assert.equal(Restock.tick(tavern, 0, 100), true);
  assert.equal(tavern.menu[0].qty, 1);
  assert.equal(Restock.tick(tavern, 199, 100), false);
  assert.equal(Restock.tick(tavern, 450, 100), true);
  assert.deepEqual([tavern.menu[0].qty, tavern.menu[1].qty, tavern.cash, tavern.lastRestock], [10, 1, 100, 400]);
});

test("opening hours may span midnight", () => {
  const hours = { auto: true, from: "16:00", to: "03:00" };
  assert.equal(Hours.isOpenAt(hours, 60), true);
  assert.equal(Hours.isOpenAt(hours, 600), false);
  assert.equal(Hours.change(hours, { before: 900, now: 970, elapsed: 70, day: 1440 }), true);
  assert.equal(Hours.change(hours, { before: 1000, now: 1010, elapsed: 10, day: 1440 }), null);
});

test("empty numbers stay empty, so nothing is counted", () => {
  const tavern = TavernModel.normalize({ name: "x", menu: [{ name: "Ale" }] });
  assert.deepEqual([tavern.cash, tavern.cashBase, tavern.menu[0].qty, tavern.checkout], [null, null, null, "10:00"]);
});

test("an instant tavern has drinks, food and rooms, and a name not yet taken", () => {
  for (const key of Object.keys(CLASSES)) {
    for (const random of [() => 0, () => 0.999999, Math.random]) {
      const roll = Quick.compose(key, random);
      const count = category => roll.menu.filter(l => l.category === category).length;
      assert.equal(count("drink"), 3);
      assert.equal(count("food"), CLASSES[key].food[0]);
      assert.equal(count("room"), CLASSES[key].roomPicks);
      assert.equal(new Set(roll.menu.map(l => l.ware)).size, roll.menu.length);
      assert.ok(roll.menu.every(l => (l.category === "room") === l.rooms > 0));
    }
  }
  const [noun, adjective] = Quick.name(() => 0, (n, a) => !(n === "key" && a === "last"));
  assert.deepEqual([noun, adjective], ["key", "last"]);
});
