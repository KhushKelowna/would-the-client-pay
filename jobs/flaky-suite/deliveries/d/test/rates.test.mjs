import assert from "node:assert/strict";
import { test } from "node:test";
import { createRates } from "../src/rates.mjs";

test("two orders in the same currency look the rate up once", async () => {
  let lookUps = 0;
  const getRate = createRates(async () => {
    lookUps++;
    return 1.37;
  });

  assert.equal(await getRate("USD"), 1.37);
  assert.equal(await getRate("USD"), 1.37);
  assert.equal(lookUps, 1);
});

test("each currency has its own rate", async () => {
  const getRate = createRates(async (currency) => ({ USD: 1.37, EUR: 1.49 })[currency]);
  assert.equal(await getRate("USD"), 1.37);
  assert.equal(await getRate("EUR"), 1.49);
});
