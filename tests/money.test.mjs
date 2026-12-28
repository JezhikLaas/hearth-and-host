import { test } from "node:test";
import assert from "node:assert/strict";
import { Money } from "../scripts/logic/money.mjs";

const VALUES = [100, 10, 1];
const typed = (...raw) => raw.map((value, i) => ({ raw: value, value: VALUES[i] }));

test("an amount is split into the coins it needs", () => {
  assert.deepEqual(Money.split(1503, VALUES), [15, "", 3]);
  assert.deepEqual(Money.split(0, VALUES), ["", "", 0]);
  assert.deepEqual(Money.split(null, VALUES), ["", "", ""]);
});

test("typed coins add up, empty everywhere means no amount", () => {
  assert.equal(Money.join(typed("15", "", "3")), 1503);
  assert.equal(Money.join(typed("", "25", "")), 250);
  assert.equal(Money.join(typed("0", "", "")), 0);
  assert.equal(Money.join(typed("", "", "")), null);
  assert.equal(Money.join(typed("-1", "2.9", "")), 20);
});
