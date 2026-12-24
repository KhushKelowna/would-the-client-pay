import assert from "node:assert/strict";
import { test } from "node:test";
import { pickReviewer } from "../src/reviewers.mjs";

const team = ["Chloe", "Dario", "Elena", "Farid"];

test("everyone except the author can be picked", (t) => {
  const picked = [0, 0.34, 0.67, 0.999].map((value) => {
    t.mock.method(Math, "random", () => value);
    return pickReviewer(team, "Chloe");
  });
  assert.deepEqual(picked, ["Dario", "Elena", "Farid", "Farid"]);
});

test("fails when nobody else is on the team", () => {
  assert.throws(() => pickReviewer(["Chloe"], "Chloe"), /Nobody else/);
});
