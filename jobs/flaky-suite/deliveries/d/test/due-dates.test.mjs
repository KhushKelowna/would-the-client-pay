import assert from "node:assert/strict";
import { test } from "node:test";
import { daysUntil } from "../src/due-dates.mjs";

test("an order due tomorrow has 1 day left", () => {
  assert.equal(daysUntil("2026-03-11", new Date("2026-03-10T00:00:00Z")), 1);
  assert.equal(daysUntil("2026-03-11", new Date("2026-03-10T23:59:59Z")), 1);
});

test("a late order has negative days left", () => {
  assert.equal(daysUntil("2026-03-01", new Date("2026-03-04T12:00:00Z")), -3);
});
