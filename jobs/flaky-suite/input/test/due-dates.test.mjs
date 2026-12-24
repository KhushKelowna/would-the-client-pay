import assert from "node:assert/strict";
import { test } from "node:test";
import { daysUntil } from "../src/due-dates.mjs";

test("an order due tomorrow has 1 day left", () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  assert.equal(daysUntil(`${tomorrow.getFullYear()}-${month}-${day}`), 1);
});

test("a late order has negative days left", () => {
  assert.equal(daysUntil("2026-03-01", new Date("2026-03-04T12:00:00Z")), -3);
});
