import assert from "node:assert/strict";
import { test } from "node:test";
import { pickReviewer } from "../src/reviewers.mjs";

const team = ["Chloe", "Dario", "Elena", "Farid"];

test("everyone except the author can be picked", () => {
  const picked = new Set();
  for (let i = 0; i < 12; i++) picked.add(pickReviewer(team, "Chloe"));
  assert.deepEqual([...picked].sort(), ["Dario", "Elena", "Farid"]);
});

test("fails when nobody else is on the team", () => {
  assert.throws(() => pickReviewer(["Chloe"], "Chloe"), /Nobody else/);
});
