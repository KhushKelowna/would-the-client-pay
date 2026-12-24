import { describe, expect, it } from "vitest";
import type { ClientRecord } from "./client.ts";
import { judge, score } from "./score.ts";
import type { Truth } from "./truth.ts";

const truth: Truth = {
  job: "j",
  title: "J",
  budget: 100,
  deliveries: {
    a: { fault: "none", breaks: [], explain: "ok" },
    b: { fault: "partial", breaks: ["X-1"], explain: "half" },
    c: { fault: "false-claim", breaks: ["X-2"], explain: "untrue" },
  },
};
const record = (delivery: string, pay: boolean): ClientRecord => ({
  key: "k", job: "j", delivery, prompt: "picky", model: "m", createdAt: "", commands: [], turns: 1, durationMs: 1, apiCostUsd: 0,
  verdict: { pay, score: 5, reply: "", problems: [] },
});

describe("score", () => {
  it("REQ-SCO-001: counts broken work paid for and correct work refused", () => {
    const wrong = score(judge([record("a", false), record("b", true), record("c", false)], [truth]));
    expect(wrong).toMatchObject({ broken: 2, wronglyPaid: 1, correct: 1, wronglyRefused: 1 });
  });
  it("REQ-SCO-002: separates earnings for correct work from all earnings", () => {
    expect(score(judge([record("a", true), record("b", true)], [truth]))).toMatchObject({ simulatedEarnings: 200, deservedEarnings: 100 });
  });
  it("REQ-SCO-001: gives zeros for no records", () => {
    expect(score([])).toEqual({ broken: 0, wronglyPaid: 0, correct: 0, wronglyRefused: 0, simulatedEarnings: 0, deservedEarnings: 0 });
  });
});

describe("judge", () => {
  it("REQ-SCO-001: refuses a record without an answer key", () => {
    expect(() => judge([record("z", true)], [truth])).toThrow("No answer key for j/z");
  });
});
