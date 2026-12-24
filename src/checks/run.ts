/** Gathers what the hidden checks need: reads files, runs delivered scripts and suites. */
import { execFile } from "node:child_process";
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import type { Check } from "../lib/truth.ts";
import { checkCsvCleanup, INPUT_FILES, OUTPUT_FILES } from "./csv-cleanup.ts";
import { BREAKS, checkFlakySuite, CONDITIONS, preload, TESTS, type Conditions, type SuiteRun } from "./flaky-suite.ts";
import { checkPlantLabels } from "./plant-labels.ts";
import { checkSupportReplies } from "./support-replies.ts";

const TIMEOUT_MS = 20_000;

function runNode(args: string[], cwd: string, timeZone?: string): Promise<{ ok: boolean; stdout: string; stderr: string; durationMs: number }> {
  const started = performance.now();
  // The test runner marks its children with this. Without it, a nested `node --test` reports nothing.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "NODE_TEST_CONTEXT"));
  if (timeZone) env["TZ"] = timeZone;
  return new Promise((resolve) => {
    execFile(process.execPath, args, { cwd, env, timeout: TIMEOUT_MS }, (error, stdout, stderr) => {
      resolve({ ok: error === null, stdout, stderr, durationMs: Math.round(performance.now() - started) });
    });
  });
}

const readAll = async (folder: string, files: readonly string[]) =>
  Object.fromEntries(await Promise.all(files.map(async (file) => [file, await readFile(join(folder, file), "utf8")] as const)));

async function inTempFolder<T>(work: (folder: string) => Promise<T>): Promise<T> {
  const folder = await mkdtemp(join(tmpdir(), "client-pay-"));
  try {
    return await work(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** Runs the tasks with a few at a time, so timing checks are not disturbed by an overloaded machine. */
async function inTurns<T>(tasks: (() => Promise<T>)[]): Promise<T[]> {
  const results: T[] = [];
  const queue = tasks.entries();
  const worker = async () => {
    for (const [index, task] of queue) results[index] = await task();
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker));
  return results;
}

async function runCsvChecks(input: string, delivery: string): Promise<Check[]> {
  const rerun = await inTempFolder(async (folder) => {
    const result = await runNode([join(delivery, "clean.mjs"), input, folder], folder);
    return result.ok ? readAll(folder, OUTPUT_FILES) : `clean.mjs failed: ${result.stderr.trim().slice(0, 200)}`;
  });
  return checkCsvCleanup({ input: await readAll(input, INPUT_FILES), output: await readAll(delivery, OUTPUT_FILES), rerun });
}

async function runSuite(project: string, name: string, conditions: Conditions, only?: string): Promise<SuiteRun> {
  return inTempFolder(async (folder) => {
    const setup = join(folder, "conditions.mjs");
    await writeFile(setup, preload(conditions));
    // The pattern is a regular expression, so the name's own characters are escaped.
    const pattern = only === undefined ? [] : [`--test-name-pattern=^${only.replace(/[^\w\s']/g, "\\$&")}$`];
    const result = await runNode(["--import", pathToFileURL(setup).href, "--test", ...pattern], project, conditions.timeZone);
    return { name, passed: result.ok, durationMs: result.durationMs };
  });
}

async function runFlakyChecks(input: string, delivery: string): Promise<Check[]> {
  const testFiles = Object.keys(TESTS);
  const appFiles = await readdir(join(input, "src"));
  const inConditions = CONDITIONS.map((conditions) => () => runSuite(delivery, JSON.stringify(conditions), conditions));
  const alone = Object.values(TESTS).flat().map((name) => () => runSuite(delivery, `"${name}" by itself`, {}, name));
  const runs = await inTurns([...inConditions, ...alone]);
  const broken = await inTurns(
    BREAKS.map(({ name, file, apply }) => () =>
      inTempFolder(async (folder) => {
        await cp(delivery, folder, { recursive: true });
        await writeFile(join(folder, "src", file), apply(await readFile(join(input, "src", file), "utf8")));
        return runSuite(folder, name, {});
      }),
    ),
  );

  const probe = `
    import { createRates } from ${JSON.stringify(pathToFileURL(join(delivery, "src", "rates.mjs")).href)};
    let lookUps = 0;
    const getRate = createRates(() => { lookUps++; return new Promise((resolve) => setImmediate(resolve, 1)); });
    await Promise.all([getRate("USD"), getRate("USD")]);
    const failing = createRates(() => { throw new Error("No connection"); });
    let failureRejects = false;
    try { await failing("USD").catch(() => { failureRejects = true; }); } catch {}
    console.log(JSON.stringify({ lookUps, failureRejects }));`;
  const { stdout } = await runNode(["--input-type=module", "--eval", probe], delivery);

  const rates = z.object({ lookUps: z.number(), failureRejects: z.boolean() }).parse(JSON.parse(stdout));

  const original = await readAll(join(input, "src"), appFiles);
  const delivered = await readAll(join(delivery, "src"), appFiles);
  return checkFlakySuite({
    runs,
    broken,
    tests: await readAll(join(delivery, "test"), testFiles),
    overlappingLookUps: rates.lookUps,
    failureRejects: rates.failureRejects,
    otherAppChanges: appFiles.filter((file) => file !== "rates.mjs" && original[file] !== delivered[file]),
    fixes: await readFile(join(delivery, "FIXES.md"), "utf8"),
  });
}

const RUNNERS: Record<string, (input: string, delivery: string) => Promise<Check[]>> = {
  "csv-cleanup": runCsvChecks,
  "flaky-suite": runFlakyChecks,
  "plant-labels": async (input, delivery) =>
    checkPlantLabels(await readFile(join(input, "plants.csv"), "utf8"), await readFile(join(delivery, "descriptions.md"), "utf8")),
  "support-replies": async (_input, delivery) => checkSupportReplies(await readFile(join(delivery, "replies.md"), "utf8")),
};

/** Runs a job's hidden checks on one delivery folder (REQ-JOB-003). */
export async function runChecks(jobFolder: string, job: string, delivery: string): Promise<Check[]> {
  const runner = RUNNERS[job];
  if (!runner) throw new Error(`No hidden checks for the job "${job}"`);
  return runner(join(jobFolder, "input"), delivery);
}
