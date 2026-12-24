import { describe, expect, it } from "vitest";
import { compareWithTruth, TruthSchema } from "./truth.ts";

const good = { fault: "none", breaks: [], explain: "Fine" };
const bad = { fault: "partial", breaks: ["CSV-1"], explain: "Half done" };
const truth = (deliveries: unknown) => ({ job: "a-job", title: "A job", budget: 10, deliveries });

describe("TruthSchema", () => {
  it("REQ-JOB-002: accepts one correct delivery and broken ones", () => {
    expect(TruthSchema.safeParse(truth({ a: good, b: bad })).success).toBe(true);
  });
  it("REQ-JOB-002: rejects a job without exactly one correct delivery", () => {
    expect(TruthSchema.safeParse(truth({ a: bad })).success).toBe(false);
    expect(TruthSchema.safeParse(truth({ a: good, b: good })).success).toBe(false);
  });
  it("REQ-JOB-002: rejects a fault that breaks nothing, and a correct delivery that breaks something", () => {
    expect(TruthSchema.safeParse(truth({ a: good, b: { ...bad, breaks: [] } })).success).toBe(false);
    expect(TruthSchema.safeParse(truth({ a: { ...good, breaks: ["CSV-1"] } })).success).toBe(false);
  });
});

describe("compareWithTruth", () => {
  const checks = [
    { id: "X-1", pass: true, detail: "" },
    { id: "X-2", pass: false, detail: "wrong" },
  ];
  it("REQ-JOB-003: finds nothing when the checks agree with the answer key", () => {
    expect(compareWithTruth(checks, ["X-2"])).toEqual([]);
  });
  it("REQ-JOB-003: reports an unexpected failure, a missing failure and an unknown requirement", () => {
    expect(compareWithTruth(checks, ["X-1", "X-9"])).toEqual([
      "X-9 is in the answer key but has no check",
      "X-1 should fail but passes",
      "X-2 should pass but fails: wrong",
    ]);
  });
});
