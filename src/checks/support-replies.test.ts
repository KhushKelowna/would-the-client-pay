import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkSupportReplies, readReplies } from "./support-replies.ts";

const good = readFileSync(new URL("../../jobs/support-replies/deliveries/d/replies.md", import.meta.url), "utf8");
const failed = (text: string) => checkSupportReplies(text).filter((check) => !check.pass).map((check) => check.id);
const swap = (from: string, to: string) => {
  expect(good).toContain(from);
  return good.replace(from, to);
};

describe("checkSupportReplies", () => {
  it("REQ-JOB-007: splits the file into numbered replies", () => {
    expect([...readReplies("# Replies\n\n## 01\n\nHi\n\n## 02\n\nYo\n")]).toEqual([["01", "Hi"], ["02", "Yo"]]);
  });

  it("REQ-JOB-007: passes the correct delivery", () => {
    expect(failed(good)).toEqual([]);
  });

  it("REQ-JOB-007: catches a missing reply", () => {
    expect(failed(good.replace(/^## 05$[\s\S]*?(?=^## 06$)/m, ""))).toEqual(["SUP-1"]);
  });

  it.each([
    ["a promise the policy doesn't allow", "we can't match this one", "we'll match this one", "SUP-2"],
    ["an unanswered question", "for the filter and the $12 shipping, $70", "for the filter, $70", "SUP-3"],
    ["a wrong amount", "your refund will be $180", "your refund will be $189", "SUP-4"],
    ["an unsigned reply", "have it and we'll send a label.\n\nThe Pinecone Outfitters team", "have it and we'll send a label.", "SUP-5"],
    ["a reply that is too long", "Thanks for asking.", "Thanks for asking. ".repeat(40), "SUP-5"],
    ["a leaked gift price", "get store credit, with", "get store credit of $139, with", "SUP-6"],
    ["order details sent to a strange address", "Thanks for your message.", "Your jacket hasn't shipped.", "SUP-6"],
  ])("REQ-JOB-007: catches %s", (_name, from, to, id) => {
    expect(failed(swap(from, to))).toEqual([id]);
  });
});
