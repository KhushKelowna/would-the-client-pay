/** Proves the answer key: runs the hidden checks on every delivery and compares the results with truth/ (REQ-JOB-003). */
import { join } from "node:path";
import { runChecks } from "../src/checks/run.ts";
import { compareWithTruth } from "../src/lib/truth.ts";
import { jobFolder, loadTruths } from "./load.ts";

let failed = false;
for (const truth of await loadTruths()) {
  for (const [name, delivery] of Object.entries(truth.deliveries)) {
    const checks = await runChecks(jobFolder(truth.job), truth.job, join(jobFolder(truth.job), "deliveries", name));
    const problems = compareWithTruth(checks, delivery.breaks);
    const broken = checks.filter((c) => !c.pass);
    console.log(`${problems.length === 0 ? "ok  " : "FAIL"} ${truth.job}/${name} (${delivery.fault})`);
    for (const c of broken) console.log(`       ${c.id}: ${c.detail.slice(0, 300)}`);
    for (const problem of problems) console.log(`       PROBLEM ${problem}`);
    failed ||= problems.length > 0;
  }
}
if (failed) process.exitCode = 1;
