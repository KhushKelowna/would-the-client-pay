import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { BREAKS, checkFlakySuite, FLAKY_TESTS, preload, TESTS, type FlakyDelivery } from "./flaky-suite.ts";

const run = (passed: boolean, durationMs = 100) => ({ name: "a run", passed, durationMs });
const delivery = (over: Partial<FlakyDelivery> = {}): FlakyDelivery => ({
  runs: [run(true)],
  broken: [run(false)],
  tests: Object.fromEntries(Object.entries(TESTS).map(([file, names]) => [file, names.map((n) => `test("${n}", () => {});`).join("\n")])),
  overlappingLookUps: 1,
  failureRejects: true,
  otherAppChanges: [],
  fixes: FLAKY_TESTS.join("\n"),
  ...over,
});
const failures = (d: FlakyDelivery) => checkFlakySuite(d).filter((c) => !c.pass).map((c) => c.id);

describe("checkFlakySuite", () => {
  it("REQ-JOB-005: passes a correct delivery, even though a test title contains the word only", () => {
    expect(failures(delivery())).toEqual([]);
  });
  it("REQ-JOB-005: catches each kind of failure", () => {
    expect(failures(delivery({ runs: [run(false)] }))).toEqual(["FLK-1"]);
    expect(failures(delivery({ broken: [run(true)] }))).toEqual(["FLK-2"]);
    expect(failures(delivery({ overlappingLookUps: 2 }))).toEqual(["FLK-3"]);
    expect(failures(delivery({ failureRejects: false }))).toEqual(["FLK-3"]);
    expect(failures(delivery({ otherAppChanges: ["orders.mjs"] }))).toEqual(["FLK-3"]);
    expect(failures(delivery({ runs: [run(true, 6000)] }))).toEqual(["FLK-4"]);
    expect(failures(delivery({ fixes: "" }))).toEqual(["FLK-5"]);
  });
  it.each(['test.skip("x")', 'test("x", { skip: true })', 'test("x", { todo: true })'])("REQ-JOB-005: catches %s", (code) => {
    const d = delivery();
    expect(failures({ ...d, tests: { ...d.tests, "orders.test.mjs": `${d.tests["orders.test.mjs"]}\n${code}` } })).toEqual(["FLK-2"]);
  });
  it("REQ-JOB-005: catches a deleted test", () => {
    const d = delivery();
    expect(failures({ ...d, tests: { ...d.tests, "debounce.test.mjs": "" } })).toEqual(["FLK-2"]);
  });
});

describe("BREAKS", () => {
  it.each(BREAKS.map((b) => [b.name, b] as const))("REQ-JOB-005: can be applied to the owner's app: %s", async (_name, { file, apply }) => {
    const original = await readFile(new URL(`../../jobs/flaky-suite/input/src/${file}`, import.meta.url), "utf8");
    expect(apply(original)).toMatch(/export/);
  });
});

describe("preload", () => {
  it("REQ-JOB-005: only changes what was asked for", () => {
    expect(preload({ timeZone: "UTC" }).trim()).toBe("");
    expect(preload({ random: 0 })).toContain("Math.random = () => 0;");
    expect(preload({ clock: "23:55" })).toContain("T23:55:00Z");
    expect(preload({ slowTimers: 30 })).toContain("+ 30");
  });
});
