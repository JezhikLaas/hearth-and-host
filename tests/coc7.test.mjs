import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CocMoney } from "../scripts/logic/coc-money.mjs";
import { Quick, HOSTS, STAFF } from "../scripts/logic/quick.mjs";
import { COC7_CATALOG, COC7_PRESETS, COC7_QUICK } from "../scripts/integration/coc7-presets.mjs";

const texts = ["de", "en"].map(l => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url))).HEARTH.CoC);
const ware = key => {
  const [house, name] = key.split(".");
  return COC7_PRESETS[house].menu.find(([, k]) => k === name);
};

test("sheet text is read as cents", () => {
  assert.equal(CocMoney.parse("$1,200"), 120000);
  assert.equal(CocMoney.parse("about 5"), null);
});

test("every ready-made house and article has its texts", () => {
  for (const text of texts) {
    for (const [key, preset] of Object.entries(COC7_PRESETS)) {
      assert.ok(text.Preset[key].name, key);
      for (const [, item] of preset.menu) assert.ok(text.Preset[key].menu[item], `${key}.${item}`);
      for (const name of ["exterior", "interior", "owner", "staff-01"]) {
        assert.ok(existsSync(new URL(`../assets/houses/coc-${key}/${name}.webp`, import.meta.url)), `${key}/${name}`);
      }
      assert.ok(readFileSync(new URL(`../assets/signs/${preset.sign}.svg`, import.meta.url)));
    }
    const names = COC7_CATALOG.map(({ key }) => {
      const [house, item] = key.split(".");
      return item ? text.Preset[house].menu[item] : text.Catalog[house];
    });
    assert.ok(names.every(Boolean));
    assert.equal(new Set(names).size, names.length, "names are unique");
  }
});

test("instant taverns only use wares that exist in both eras", () => {
  assert.equal(COC7_QUICK.hosts.length, HOSTS.length);
  assert.equal(COC7_QUICK.staff.length, STAFF.length);
  for (const [name, offer] of Object.entries(COC7_QUICK.classes)) {
    const keys = [...offer.drink[1], ...offer.food[1], ...offer.goods[1], ...offer.rooms.map(r => r[0])];
    for (const key of keys) assert.ok(ware(key)?.[2].standard > 0 && ware(key)?.[2].modern > 0, `${name}: ${key}`);
    assert.ok(Quick.compose(name, Math.random, () => false, COC7_QUICK).menu.length > 0);
  }
});
