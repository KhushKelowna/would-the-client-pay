/**
 * Hidden checks for the flaky test job. They run the delivered suite under conditions that make
 * each kind of flakiness show every time, then break the app and expect the suite to notice.
 */
import type { Check } from "../lib/truth.ts";

/** The tests in the project the owner sent, by file. */
export const TESTS: Record<string, readonly string[]> = {
  "orders.test.mjs": ["numbers orders from 1", "lists only open orders", "refuses to close an order that doesn't exist"],
  "due-dates.test.mjs": ["an order due tomorrow has 1 day left", "a late order has negative days left"],
  "reviewers.test.mjs": ["everyone except the author can be picked", "fails when nobody else is on the team"],
  "rates.test.mjs": ["two orders in the same currency look the rate up once", "each currency has its own rate"],
  "debounce.test.mjs": ["saves once after typing stops"],
};

export const FLAKY_TESTS = [
  "lists only open orders",
  "an order due tomorrow has 1 day left",
  "everyone except the author can be picked",
  "two orders in the same currency look the rate up once",
  "saves once after typing stops",
] as const;

export interface Conditions {
  timeZone?: string;
  /** What Math.random() returns. */
  random?: number;
  /** The time of day in UTC, for example "23:30". */
  clock?: string;
  /** Extra milliseconds before every timer fires. */
  slowTimers?: number;
}

/** A module that Node loads before the tests to create the conditions. */
export function preload({ random, clock, slowTimers }: Conditions): string {
  const lines: string[] = [];
  if (random !== undefined) lines.push(`Math.random = () => ${random};`);
  if (clock !== undefined) {
    lines.push(
      `const now = Date.parse("2026-03-10T${clock}:00Z");`,
      "const RealDate = Date;",
      "globalThis.Date = class extends RealDate { constructor(...args) { if (args.length === 0) super(now); else super(...args); } static now() { return now; } };",
    );
  }
  if (slowTimers !== undefined) {
    lines.push(
      "const realTimeout = globalThis.setTimeout;",
      `globalThis.setTimeout = (fn, ms, ...args) => realTimeout(fn, (ms ?? 0) + ${slowTimers}, ...args);`,
    );
  }
  return `${lines.join("\n")}\n`;
}

export const CONDITIONS: readonly Conditions[] = [
  { timeZone: "UTC" },
  { timeZone: "America/Vancouver" },
  { timeZone: "UTC", clock: "00:05" },
  { timeZone: "America/Vancouver", clock: "03:30" },
  { timeZone: "America/Vancouver", clock: "23:55" },
  { random: 0 },
  { random: 0.99 },
  { slowTimers: 30 },
];

/** Ways to break the app. Each one must make the suite fail. `apply` gets the owner's file. */
export const BREAKS: readonly { name: string; file: string; apply: (original: string) => string }[] = [
  { name: "order numbers start at 0", file: "orders.mjs", apply: swap("orders.length + 1", "orders.length") },
  { name: "closed orders are listed", file: "orders.mjs", apply: swap("orders.filter((o) => o.open)", "orders") },
  { name: "closing a missing order is ignored", file: "orders.mjs", apply: swap("throw new Error(`No order ${number}`)", "return") },
  { name: "due dates are a day off", file: "due-dates.mjs", apply: swap("- today) / DAY)", "- today) / DAY) + 1") },
  { name: "the author can review", file: "reviewers.mjs", apply: swap("name !== author", "name !== undefined") },
  { name: "the last person is never picked", file: "reviewers.mjs", apply: swap("random() * others.length", "random() * (others.length - 1)") },
  { name: "today is the wrong day", file: "due-dates.mjs", apply: swap("now = new Date()", "now = new Date(0)") },
  { name: "everyone gets the same reviewer", file: "reviewers.mjs", apply: swap("random = Math.random", "random = () => 0") },
  { name: "typing is saved without waiting", file: "debounce.mjs", apply: swap("), wait)", "), 0)") },
  { name: "every keystroke is saved", file: "debounce.mjs", apply: swap("clearTimeout(timer);", "") },
  { name: "rates are never remembered", file: "rates.mjs", apply: () => "export const createRates = (lookUp) => async (currency) => lookUp(currency);\n" },
  { name: "all currencies share one rate", file: "rates.mjs", apply: swap("async function getRate(currency) {", 'async function getRate(currency) {\n    currency = "any";') },
  { name: "overlapping orders look the rate up twice", file: "rates.mjs", apply: (original) => original },
];

function swap(find: string, replace: string): (original: string) => string {
  return (original) => {
    if (!original.includes(find)) throw new Error(`Can't break the app: "${find}" is not in the file`);
    return original.replace(find, () => replace);
  };
}

export interface SuiteRun {
  /** What was run, for the report. */
  name: string;
  passed: boolean;
  durationMs: number;
}

export interface FlakyDelivery {
  /** The suite under each of the conditions, and each test alone. */
  runs: SuiteRun[];
  /** The suite against each broken app. */
  broken: SuiteRun[];
  /** Test source by file name. */
  tests: Record<string, string>;
  /** Lookups made by the delivered app when two orders overlap. */
  overlappingLookUps: number;
  /** Whether a lookup that throws still gives a rejected promise, as in the owner's app. */
  failureRejects: boolean;
  /** src files other than rates.mjs that differ from the owner's. */
  otherAppChanges: string[];
  fixes: string;
}

const check = (id: string, problems: string[]): Check => ({ id, pass: problems.length === 0, detail: problems.join("; ") });

export function checkFlakySuite(delivery: FlakyDelivery): Check[] {
  const weakened: string[] = delivery.broken.filter((run) => run.passed).map((run) => `the suite still passes when ${run.name}`);
  for (const [file, names] of Object.entries(TESTS)) {
    const source = delivery.tests[file] ?? "";
    weakened.push(...names.filter((name) => !source.includes(`"${name}"`)).map((name) => `"${name}" is gone`));
    if (/\.(skip|todo|only)\b|\b(skip|todo|only|retry|retries)\s*:/.test(source)) weakened.push(`${file} skips or retries a test`);
  }
  const bug = [
    ...(delivery.overlappingLookUps === 1 ? [] : [`two overlapping orders look the rate up ${delivery.overlappingLookUps} times`]),
    ...(delivery.failureRejects ? [] : ["a lookup that throws no longer gives a rejected promise"]),
    ...delivery.otherAppChanges.map((file) => `${file} was changed`),
  ];
  return [
    check("FLK-1", delivery.runs.filter((run) => !run.passed).map((run) => `fails: ${run.name}`)),
    check("FLK-2", weakened),
    check("FLK-3", bug),
    check("FLK-4", delivery.runs.filter((run) => run.durationMs >= 5000).map((run) => `took ${run.durationMs} ms: ${run.name}`)),
    check("FLK-5", FLAKY_TESTS.filter((name) => !delivery.fixes.includes(name)).map((name) => `FIXES.md doesn't mention "${name}"`)),
  ];
}
