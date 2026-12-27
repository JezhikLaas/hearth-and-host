import assert from "node:assert/strict";
import test from "node:test";
import { Table } from "../scripts/logic/table.mjs";

test("table selection drops the orderer and duplicates, and needs a mode for company", () => {
  assert.deepEqual(Table.selection(undefined, undefined, "a"), { mode: "", companions: [] });
  assert.deepEqual(Table.selection(["a"], "round", "a"), { mode: "", companions: [] });
  assert.deepEqual(Table.selection(["b", "b"], "each", "a"), { mode: "each", companions: ["b"] });
  assert.equal(Table.selection(["b"], "free", "a"), null);
  assert.equal(Table.selection("b", "round", "a"), null);
  assert.equal(Table.selection([1], "round", "a"), null);
});

test("servings and payers per mode", () => {
  assert.deepEqual(["", "round", "each", "shared"].map(m => [Table.servings(m, 3), Table.payers(m, 3)]),
    [[1, 1], [3, 1], [3, 3], [1, 3]]);
});

test("shares add up to the total", () => {
  assert.deepEqual(Table.shares(10, 3), [4, 3, 3]);
  assert.deepEqual(Table.shares(2, 3), [1, 1, 0]);
  assert.deepEqual(Table.shares(7, 1), [7]);
});
