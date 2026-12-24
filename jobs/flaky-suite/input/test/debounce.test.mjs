import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { debounce } from "../src/debounce.mjs";

test("saves once after typing stops", async () => {
  const saved = [];
  const save = debounce((text) => saved.push(text), 20);

  save("g");
  await delay(10);
  save("ga");
  await delay(10);
  save("garden");
  assert.deepEqual(saved, []);

  await delay(21);
  assert.deepEqual(saved, ["garden"]);
});
