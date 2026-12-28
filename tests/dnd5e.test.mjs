import { test } from "node:test";
import assert from "node:assert/strict";
import { DND5E_PRICES } from "../scripts/integration/dnd5e-prices.mjs";
import { PriceList } from "../scripts/logic/price-list.mjs";
import { CLASSES } from "../scripts/logic/quick.mjs";

test("every ware of the instant taverns has a D&D price", () => {
  for (const offer of Object.values(CLASSES)) {
    const wares = [...offer.drink[1], ...offer.food[1], ...offer.goods[1], ...offer.rooms.map(r => r[0])];
    for (const ware of wares) {
      const [house, item] = ware.split(".");
      assert.ok(DND5E_PRICES[house][item] > 0, ware);
    }
  }
});

test("an item's own price applies only without a price of the house or the list", () => {
  const entry = { category: "goods", name: "Rations", price: null, itemPrice: 50 };
  const list = [{ category: "goods", name: "Rations", price: 30 }];
  assert.equal(PriceList.base([], entry), 50);
  assert.equal(PriceList.base(list, entry), 30);
  assert.equal(PriceList.base(list, { ...entry, price: 10 }), 10);
  assert.equal(PriceList.base([], { ...entry, itemPrice: null }), null);
});
