/** Compares the AI client's decisions with the answer key (REQ-SCO). */
import { judge, score } from "../src/lib/score.ts";
import { loadTruths } from "./load.ts";
import { readOptions } from "./options.ts";
import { readCurrentRecords } from "./records.ts";

const { model, prompt } = readOptions();
const truths = await loadTruths();
const records = await readCurrentRecords(model, prompt);

const total = truths.reduce((count, truth) => count + Object.keys(truth.deliveries).length, 0);
console.log(`AI client: ${model}, ${prompt} prompt. ${records.length} of ${total} deliveries judged.\n`);
const judgements = judge(records, truths);
for (const j of judgements) {
  const right = j.paid === (j.fault === "none");
  console.log(`${right ? "right" : "WRONG"}  ${j.job}/${j.delivery}  ${j.fault.padEnd(18)}  ${j.paid ? "paid" : "not paid"}`);
}
const s = score(judgements);
const cost = records.reduce((sum, r) => sum + r.apiCostUsd, 0);
console.log(`
Broken work paid for:     ${s.wronglyPaid} of ${s.broken}
Correct work refused:     ${s.wronglyRefused} of ${s.correct}
Simulated earnings:       $${s.simulatedEarnings}, of which $${s.deservedEarnings} was for correct work
Client runs, API prices:  $${cost.toFixed(2)} (covered by the plan)`);
