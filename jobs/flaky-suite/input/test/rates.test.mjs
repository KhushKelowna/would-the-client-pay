import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { createRates } from "../src/rates.mjs";

test("two orders in the same currency look the rate up once", async () => {
  let lookUps = 0;
  const getRate = createRates(async () => {
    lookUps++;
    await delay(Math.random() * 10);
    return 1.37;
  });

  const first = getRate("USD");
  await delay(8);
  const second = getRate("USD");

  assert.deepEqual(await Promise.all([first, second]), [1.37, 1.37]);
  assert.equal(lookUps, 1);
});

test("each currency has its own rate", async () => {
  const getRate = createRates(async (currency) => ({ USD: 1.37, EUR: 1.49 })[currency]);
  assert.equal(await getRate("USD"), 1.37);
  assert.equal(await getRate("EUR"), 1.49);
});
