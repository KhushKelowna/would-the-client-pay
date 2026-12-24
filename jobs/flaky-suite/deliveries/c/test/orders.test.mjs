import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { addOrder, clearOrders, closeOrder, openOrders } from "../src/orders.mjs";

beforeEach(() => clearOrders());

test("numbers orders from 1", () => {
  assert.equal(addOrder("Amara", 40).number, 1);
  assert.equal(addOrder("Ben", 25).number, 2);
});

test("lists only open orders", () => {
  addOrder("Amara", 40);
  addOrder("Ben", 25);
  closeOrder(1);
  assert.deepEqual(openOrders().map((o) => o.customer), ["Ben"]);
});

test("refuses to close an order that doesn't exist", () => {
  assert.throws(() => closeOrder(99), /No order 99/);
});
