import assert from "node:assert/strict";
import { test } from "node:test";
import { debounce } from "../src/debounce.mjs";

test("saves once after typing stops", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const saved = [];
  const save = debounce((text) => saved.push(text), 20);

  save("g");
  t.mock.timers.tick(10);
  save("ga");
  t.mock.timers.tick(10);
  save("garden");
  t.mock.timers.tick(19);
  assert.deepEqual(saved, []);

  t.mock.timers.tick(1);
  assert.deepEqual(saved, ["garden"]);
});
