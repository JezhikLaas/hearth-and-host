import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATALOG, Stock } from "../scripts/logic/catalog.mjs";
import { DND5E_PRICES } from "../scripts/integration/dnd5e-prices.mjs";

test("every shipped article has a name in both languages and a D&D price", () => {
  for (const lang of ["de", "en"]) {
    const { HEARTH } = JSON.parse(readFileSync(new URL(`../lang/${lang}.json`, import.meta.url)));
    const names = CATALOG.map(({ key }) => {
      const [house, ware] = key.split(".");
      return ware ? HEARTH.Preset[house].menu[ware] : HEARTH.Catalog[house];
    });
    assert.ok(names.every(Boolean), lang);
    assert.equal(new Set(names).size, names.length, `${lang}: names are unique`);
  }
  for (const { key } of CATALOG) {
    const [house, ware] = key.includes(".") ? key.split(".") : ["catalog", key];
    assert.ok(DND5E_PRICES[house][ware] > 0, key);
  }
});

test("the stock keeps one article per name, with the full quantity", () => {
  const ale = { id: "a", category: "drink", name: "Ale", price: 1, qty: 3, restock: 40 };
  const stock = Stock.add(Stock.add([], ale), { ...ale, name: " ale", price: 2 });
  assert.deepEqual(stock, [{ category: "drink", name: " ale", price: 2, qty: 40, restock: 40 }]);
  assert.deepEqual(Stock.remove(stock, [Stock.key(ale)]), []);
});
