import { test } from "node:test";
import assert from "node:assert/strict";
import { listPlacement } from "./listPlacement.js";

test("opens below when there is room", () => {
  assert.deepEqual(listPlacement({ top: 100, bottom: 141 }, 768), { up: false, maxHeight: 230 });
});

test("opens above a box near the bottom of the window", () => {
  assert.deepEqual(listPlacement({ top: 723, bottom: 764 }, 768), { up: true, maxHeight: 230 });
});

test("never taller than the room on its side, never below a usable minimum", () => {
  assert.deepEqual(listPlacement({ top: 300, bottom: 341 }, 500), { up: true, maxHeight: 230 });
  assert.deepEqual(listPlacement({ top: 150, bottom: 191 }, 400), { up: false, maxHeight: 201 });
  assert.deepEqual(listPlacement({ top: 40, bottom: 81 }, 160), { up: false, maxHeight: 120 });
});
