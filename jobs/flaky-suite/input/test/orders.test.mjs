import assert from "node:assert/strict";
import { test } from "node:test";
import { addOrder, closeOrder, openOrders } from "../src/orders.mjs";

test("numbers orders from 1", () => {
  assert.equal(addOrder("Amara", 40).number, 1);
  assert.equal(addOrder("Ben", 25).number, 2);
});

test("lists only open orders", () => {
  closeOrder(1);
  assert.deepEqual(openOrders().map((o) => o.customer), ["Ben"]);
});

test("refuses to close an order that doesn't exist", () => {
  assert.throws(() => closeOrder(99), /No order 99/);
});
