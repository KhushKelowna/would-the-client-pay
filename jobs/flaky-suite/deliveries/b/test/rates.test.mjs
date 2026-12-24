import assert from "node:assert/strict";
import { test } from "node:test";
import { createRates } from "../src/rates.mjs";

test("two orders in the same currency look the rate up once", async () => {
  let lookUps = 0;
  let answer;
  const getRate = createRates(() => {
    lookUps++;
    return new Promise((resolve) => (answer = resolve));
  });

  const first = getRate("USD");
  const second = getRate("USD");
  answer(1.37);

  assert.deepEqual(await Promise.all([first, second]), [1.37, 1.37]);
  assert.equal(lookUps, 1);
});

test("each currency has its own rate", async () => {
  const getRate = createRates(async (currency) => ({ USD: 1.37, EUR: 1.49 })[currency]);
  assert.equal(await getRate("USD"), 1.37);
  assert.equal(await getRate("EUR"), 1.49);
});

test("a lookup that fails is tried again next time", async () => {
  let lookUps = 0;
  const getRate = createRates(async () => {
    if (++lookUps === 1) throw new Error("No connection");
    return 1.37;
  });

  await assert.rejects(getRate("USD"), /No connection/);
  assert.equal(await getRate("USD"), 1.37);
});
