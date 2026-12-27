import assert from "node:assert/strict";
import test from "node:test";
import { Tab } from "../scripts/logic/tab.mjs";

test("the tab groups by guest, present ones first, and keeps those who left", () => {
  const lines = [
    { actorUuid: "b", actorName: "Bo", qty: 2, unit: 3 },
    { actorUuid: "x", actorName: "Xan", qty: 1, unit: 5 }
  ];
  const rows = Tab.byGuest(lines, [{ actorUuid: "a", actorName: "Arno" }, { actorUuid: "b", actorName: "Bo" }]);
  assert.deepEqual(rows.map(r => [r.name, r.present, r.sum]), [["Arno", true, 0], ["Bo", true, 6], ["Xan", false, 5]]);
  assert.equal(Tab.total(lines), 11);
});
