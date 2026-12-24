import assert from "node:assert/strict";
import { test } from "node:test";
import { daysUntil } from "../src/due-dates.mjs";

test("an order due tomorrow has 1 day left", (t) => {
  for (const now of [new Date(2026, 2, 10, 9, 0), new Date(2026, 2, 10, 18, 0)]) {
    t.mock.timers.enable({ apis: ["Date"], now: now });
    assert.equal(daysUntil("2026-03-11"), 1);
    t.mock.timers.reset();
  }
});

test("a late order has negative days left", () => {
  assert.equal(daysUntil("2026-03-01", new Date("2026-03-04T12:00:00Z")), -3);
});
